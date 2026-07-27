"use client";

import * as React from "react";
import {
  CircleX,
  Copy,
  FilePlus2,
  LoaderCircle,
  MoreHorizontal,
  Pencil,
  ReceiptText,
  SlidersHorizontal,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { DropdownMenu } from "radix-ui";

import { Field, FieldGroup, FieldStack, Select, TextInput } from "@/app/wizard/components/field";
import { AppShellView } from "@/components/app-shell/app-shell-view";
import { Button } from "@/components/ui/button";
import { Popup } from "@/components/ui/popup";
import type { MovementFieldError, MovementInput, MovementType } from "@/lib/finance/domain/movement";
import { createDefaultMovementListSearchParams } from "@/lib/finance/domain/movement-validation";
import { formatMoney } from "@/lib/finance/client/format";
import { cn } from "@/lib/utils";

type MovementItem = {
  id: string;
  type: MovementType;
  amount: number;
  currency: string;
  occurredAt: string;
  accountId: string;
  accountName: string;
  categoryId: string;
  categoryName: string;
  subcategoryId: string | null;
  subcategoryName: string | null;
  description: string;
  notes: string | null;
  status: "active" | "cancelled";
  cancellationReason: string | null;
  cancelledAt: string | null;
};

type MovementResult = {
  items: MovementItem[];
  pagination: { nextCursor: string | null };
};

type Account = { id: string; name: string; currency: string };
type Category = {
  id: string;
  kind: MovementType;
  name: string;
  subcategories: { id: string; name: string }[];
};

type MovimientosClientProps = {
  initial: MovementResult;
  initialQuery: string;
  accounts: Account[];
  categories: Category[];
};

type FormMode = "create" | "edit" | "duplicate";
type FormState = Omit<MovementInput, "amount" | "occurredAt"> & {
  amount: string;
  occurredAt: string;
};

/** Modal de captura abierto: qué se está registrando y con qué valores arranca. */
type MovementEditor = {
  /** Cambia en cada reinicio para remontar el formulario con nuevos valores iniciales. */
  seed: number;
  mode: FormMode;
  movementId?: string;
  initial: FormState;
};

const inputClass =
  "h-10 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function createDefaultMovementForm(accounts: Account[], categories: Category[]): FormState {
  const account = accounts[0];
  const category = categories.find((item) => item.kind === "expense") ?? categories[0];
  return {
    type: category?.kind ?? "expense",
    amount: "",
    currency: account?.currency ?? "MXN",
    occurredAt: new Date().toISOString().slice(0, 10),
    accountId: account?.id ?? "",
    categoryId: category?.id ?? "",
    subcategoryId: null,
    description: "",
    notes: null,
  };
}

function formFromMovement(item: MovementItem): FormState {
  return {
    type: item.type,
    amount: String(item.amount),
    currency: item.currency,
    occurredAt: item.occurredAt.slice(0, 10),
    accountId: item.accountId,
    categoryId: item.categoryId,
    subcategoryId: item.subcategoryId,
    description: item.description,
    notes: item.notes,
  };
}

/**
 * Tras guardar en modo captura, el siguiente registro suele compartir tipo, cuenta y fecha.
 * Conservarlos evita repetir cuatro campos por movimiento.
 */
export function nextCaptureForm(accounts: Account[], categories: Category[], previous: FormState): FormState {
  return {
    ...createDefaultMovementForm(accounts, categories),
    type: previous.type,
    accountId: previous.accountId,
    currency: previous.currency,
    categoryId: previous.categoryId,
    subcategoryId: null,
    occurredAt: previous.occurredAt,
  };
}

/** Fecha de hoy en formato `YYYY-MM-DD`, tope del selector de fecha. */
export function todayInputValue(now: Date = new Date()): string {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

export function toMovementPayload(values: FormState): MovementInput | null {
  const amount = Number(values.amount);
  if (
    !values.occurredAt ||
    values.occurredAt > todayInputValue() ||
    !values.accountId ||
    !values.categoryId ||
    !values.description.trim() ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    return null;
  }
  return {
    ...values,
    amount,
    occurredAt: new Date(`${values.occurredAt}T12:00:00`).toISOString(),
    notes: values.notes?.trim() || null,
  };
}

function queryWith(form: HTMLFormElement): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of new FormData(form).entries()) {
    if (typeof value === "string" && value) params.set(key, value);
  }
  params.set("status", params.get("status") || "active");
  return params;
}

function errorMessage(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const error = (data as { error?: { message?: string } }).error;
  return error?.message ?? fallback;
}

function fieldErrors(data: unknown): MovementFieldError[] {
  if (!data || typeof data !== "object") return [];
  const fields = (data as { error?: { fields?: unknown } }).error?.fields;
  return Array.isArray(fields) ? (fields as MovementFieldError[]) : [];
}

/**
 * Cuántos criterios difieren de la consulta por defecto. Alimenta el indicador del botón "Filtros".
 * Un parámetro ausente equivale al valor por defecto: la URL omite `from`/`to` mientras nadie los toque.
 */
export function countActiveFilters(params: URLSearchParams, defaults: URLSearchParams): number {
  const keys = ["q", "from", "to", "type", "accountId", "categoryId", "status"];
  return keys.filter((key) => {
    const fallback = defaults.get(key) ?? "";
    return (params.get(key) ?? fallback) !== fallback;
  }).length;
}

export function MovimientosClient({
  initial,
  initialQuery,
  accounts,
  categories,
}: MovimientosClientProps) {
  const router = useRouter();
  const [data, setData] = React.useState(initial);
  const [query, setQuery] = React.useState(initialQuery);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [cancelling, setCancelling] = React.useState<MovementItem | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [editor, setEditor] = React.useState<MovementEditor | null>(null);

  async function load(nextQuery: string, append = false): Promise<void> {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/movimientos?${nextQuery}`, { cache: "no-store" });
      const payload: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        setError(errorMessage(payload, "No pudimos cargar los movimientos."));
        return;
      }
      const next = payload as MovementResult;
      setData((current) =>
        append
          ? { ...next, items: [...current.items, ...next.items] }
          : { items: next.items, pagination: next.pagination },
      );
    } catch {
      setError("Error de red. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  function updateQuery(next: URLSearchParams, options?: { append?: boolean }): void {
    next.delete("cursor");
    const defaults = createDefaultMovementListSearchParams();
    if (!next.get("status")) next.set("status", defaults.get("status") ?? "active");
    if (!next.get("from")) next.set("from", defaults.get("from") ?? "");
    if (!next.get("to")) next.set("to", defaults.get("to") ?? "");
    const nextQuery = next.toString();
    setQuery(nextQuery);
    router.replace(`/movimientos?${nextQuery}`, { scroll: false });
    void load(nextQuery, options?.append);
  }

  function applyFilters(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    updateQuery(queryWith(event.currentTarget));
  }

  function resetFilters(): void {
    const nextQuery = createDefaultMovementListSearchParams().toString();
    setQuery(nextQuery);
    router.replace(`/movimientos?${nextQuery}`, { scroll: false });
    void load(nextQuery);
  }

  function openCreate(): void {
    setEditor({ seed: 0, mode: "create", initial: createDefaultMovementForm(accounts, categories) });
  }

  function openFrom(mode: FormMode, item: MovementItem): void {
    setEditor({
      seed: 0,
      mode,
      movementId: mode === "edit" ? item.id : undefined,
      initial: formFromMovement(item),
    });
  }

  /**
   * Tras crear, el modal sigue abierto y listo para el siguiente registro: capturar varios
   * movimientos seguidos es el caso normal y cerrar el diálogo en cada uno lo vuelve tedioso.
   * Editar y duplicar sí cierran, porque apuntan a un movimiento concreto.
   */
  function afterSave(mode: FormMode, values: FormState): void {
    if (mode !== "create") {
      setEditor(null);
      return;
    }
    setEditor((current) =>
      current
        ? {
            seed: current.seed + 1,
            mode: "create",
            initial: nextCaptureForm(accounts, categories, values),
          }
        : current,
    );
  }

  async function refreshAfterMutation(message: string): Promise<void> {
    await load(query);
    router.refresh();
    setNotice(message);
  }

  const params = React.useMemo(() => new URLSearchParams(query), [query]);
  const defaults = React.useMemo(() => createDefaultMovementListSearchParams(), []);
  const status = (params.get("status") as "active" | "cancelled" | "all" | null) ?? "active";
  const activeFilters = countActiveFilters(params, defaults);
  const dayGroups = React.useMemo(() => groupMovementsByDay(data.items), [data.items]);

  return (
    <AppShellView
      title="Movimientos"
      description="Registra tus ingresos y gastos. El análisis del periodo vive en Reportes."
    >
      <div className="space-y-4">
        <section className="space-y-4" aria-busy={loading}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                aria-expanded={filtersOpen}
                aria-controls="movements-filters"
                onClick={() => setFiltersOpen((current) => !current)}
              >
                <SlidersHorizontal aria-hidden="true" />
                Filtros
                {activeFilters > 0 ? (
                  <span className="ml-1 inline-flex size-5 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {activeFilters}
                    <span className="sr-only"> filtros activos</span>
                  </span>
                ) : null}
              </Button>
              {activeFilters > 0 ? (
                <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
                  Limpiar filtros
                </Button>
              ) : null}
            </div>
            <Button type="button" onClick={openCreate}>
              <FilePlus2 aria-hidden="true" />
              Registrar movimiento
            </Button>
          </div>

          {filtersOpen ? (
            <MovementsFiltersPanel
              id="movements-filters"
              params={params}
              accounts={accounts}
              categories={categories}
              loading={loading}
              status={status}
              onSubmit={applyFilters}
              onReset={resetFilters}
            />
          ) : null}

          <section className="overflow-hidden rounded-[28px] border border-border/70 bg-card shadow-sm">
            {error ? (
              <div role="alert" className="border-b border-destructive/30 bg-destructive/10 px-5 py-5 text-sm">
                <p className="font-semibold">No pudimos mostrar los movimientos</p>
                <p className="mt-1 text-muted-foreground">{error}</p>
                <Button className="mt-4" variant="outline" onClick={() => void load(query)}>
                  Reintentar
                </Button>
              </div>
            ) : null}

            {loading && data.items.length === 0 ? (
              <MovementsFeedSkeleton />
            ) : data.items.length === 0 && !loading ? (
              <EmptyState
                hasFilters={activeFilters > 0}
                onCreate={openCreate}
                onClearFilters={resetFilters}
              />
            ) : (
              <>
                <MovementsFeed
                  groups={dayGroups}
                  onEdit={(item) => openFrom("edit", item)}
                  onDuplicate={(item) => openFrom("duplicate", item)}
                  onCancel={setCancelling}
                />

                {data.pagination.nextCursor ? (
                  <div className="flex justify-center border-t border-border/70 px-5 py-4">
                    <Button
                      variant="outline"
                      disabled={loading}
                      onClick={() => {
                        const next = new URLSearchParams(query);
                        next.set("cursor", data.pagination.nextCursor!);
                        void load(next.toString(), true);
                      }}
                    >
                      {loading ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
                      Cargar más
                    </Button>
                  </div>
                ) : null}
              </>
            )}
          </section>
        </section>
      </div>

      {editor && (
        <MovementEditorDialog
          key={editor.seed}
          editor={editor}
          accounts={accounts}
          categories={categories}
          onClose={() => setEditor(null)}
          onSaved={async (values) => {
            const message = editor.mode === "edit" ? "Movimiento actualizado." : "Movimiento guardado.";
            afterSave(editor.mode, values);
            await refreshAfterMutation(message);
          }}
        />
      )}

      {cancelling && (
        <CancelDialog
          item={cancelling}
          onClose={() => setCancelling(null)}
          onCancelled={async () => {
            setCancelling(null);
            await refreshAfterMutation("Movimiento cancelado.");
          }}
        />
      )}

      {notice && (
        <Popup variant="success" title="Listo" autoClose={3000} onClose={() => setNotice(null)}>
          {notice}
        </Popup>
      )}
    </AppShellView>
  );
}

function Filter({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return <label className={cn("flex min-w-0 flex-col gap-1.5 text-xs font-medium text-muted-foreground", className)}>{label}{children}</label>;
}

function MovementsFeed({
  groups,
  onEdit,
  onDuplicate,
  onCancel,
}: {
  groups: Array<{ date: string; label: string; items: MovementItem[] }>;
  onEdit: (item: MovementItem) => void;
  onDuplicate: (item: MovementItem) => void;
  onCancel: (item: MovementItem) => void;
}) {
  return (
    <section>
      <div className="border-b border-border/70 px-5 py-4">
        <h2 className="font-semibold">Registro</h2>
        <p className="text-sm text-muted-foreground">Los movimientos se agrupan por día y los cancelados se conservan para trazabilidad.</p>
      </div>
      <div className="divide-y divide-border/70">
        {groups.map((group) => (
          <MovementDayGroup
            key={group.date}
            group={group}
            onEdit={onEdit}
            onDuplicate={onDuplicate}
            onCancel={onCancel}
          />
        ))}
      </div>
    </section>
  );
}

function MovementDayGroup({
  group,
  onEdit,
  onDuplicate,
  onCancel,
}: {
  group: { date: string; label: string; items: MovementItem[] };
  onEdit: (item: MovementItem) => void;
  onDuplicate: (item: MovementItem) => void;
  onCancel: (item: MovementItem) => void;
}) {
  return (
    <section>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border/60 bg-card/95 px-5 py-3 backdrop-blur">
        <h3 className="text-sm font-semibold text-foreground">{group.label}</h3>
        <p className="text-xs text-muted-foreground">{group.items.length} movimiento{group.items.length === 1 ? "" : "s"}</p>
      </div>
      <ul className="divide-y divide-border/70">
        {group.items.map((item) => (
          <MovementRow
            key={item.id}
            item={item}
            onEdit={onEdit}
            onDuplicate={onDuplicate}
            onCancel={onCancel}
          />
        ))}
      </ul>
    </section>
  );
}

function MovementRow({ item, onEdit, onDuplicate, onCancel }: { item: MovementItem; onEdit: (item: MovementItem) => void; onDuplicate: (item: MovementItem) => void; onCancel: (item: MovementItem) => void }) {
  return (
    <li className={cn("px-5 py-4 transition-colors hover:bg-muted/20", item.status === "cancelled" && "bg-muted/20 text-muted-foreground")}>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-base font-semibold text-foreground">{item.description}</p>
            <StatusBadge item={item} />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span>{formatTime(item.occurredAt)}</span>
            <span>{item.accountName}</span>
            <span>{item.categoryName}{item.subcategoryName ? ` · ${item.subcategoryName}` : ""}</span>
          </div>
          {item.notes ? <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{item.notes}</p> : null}
        </div>

        <div className="flex items-start gap-2 md:ml-4">
          <div className="text-right">
            <p className={cn("text-base font-semibold tabular-nums", item.type === "income" ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400")}>
              {item.type === "income" ? "+" : "−"}{formatMoney(item.amount, item.currency)}
            </p>
            <p className="mt-1 text-xs uppercase tracking-[0.16em] text-muted-foreground">{item.currency}</p>
          </div>
          <ActionsMenu item={item} onEdit={onEdit} onDuplicate={onDuplicate} onCancel={onCancel} />
        </div>
      </div>
    </li>
  );
}

function StatusBadge({ item }: { item: MovementItem }) {
  return item.status === "active" ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400"><span aria-hidden="true">●</span>Activo</span> : <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-1 text-xs font-medium text-muted-foreground"><CircleX className="size-3" aria-hidden="true" />Cancelado</span>;
}

function ActionsMenu({ item, onEdit, onDuplicate, onCancel }: { item: MovementItem; onEdit: (item: MovementItem) => void; onDuplicate: (item: MovementItem) => void; onCancel: (item: MovementItem) => void }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={`Abrir acciones para ${item.description}`}>
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-[180px] overflow-hidden rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {item.status === "active" ? (
            <DropdownMenu.Item
              onSelect={() => onEdit(item)}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm outline-none data-[highlighted]:bg-muted/70"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Editar
            </DropdownMenu.Item>
          ) : null}
          <DropdownMenu.Item
            onSelect={() => onDuplicate(item)}
            className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm outline-none data-[highlighted]:bg-muted/70"
          >
            <Copy className="size-3.5" aria-hidden="true" />
            Duplicar
          </DropdownMenu.Item>
          {item.status === "active" ? (
            <DropdownMenu.Item
              onSelect={() => onCancel(item)}
              className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-destructive outline-none data-[highlighted]:bg-destructive/10"
            >
              <CircleX className="size-3.5" aria-hidden="true" />
              Cancelar
            </DropdownMenu.Item>
          ) : null}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function EmptyState({
  hasFilters,
  onCreate,
  onClearFilters,
}: {
  hasFilters: boolean;
  onCreate: () => void;
  onClearFilters: () => void;
}) {
  return (
    <section className="flex flex-col items-center px-5 py-16 text-center">
      <ReceiptText className="size-8 text-muted-foreground" aria-hidden="true" />
      <h2 className="mt-4 font-semibold">
        {hasFilters ? "No encontramos movimientos con este filtro" : "Aún no tienes movimientos en este periodo"}
      </h2>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        {hasFilters
          ? "Ajusta o limpia los filtros para volver a un rango más amplio."
          : "Registra el primero desde el panel de arriba."}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Button onClick={onCreate}>Ir a registrar</Button>
        {hasFilters ? <Button variant="outline" onClick={onClearFilters}>Limpiar filtros</Button> : null}
      </div>
    </section>
  );
}

function MovementsFeedSkeleton() {
  return (
    <section className="space-y-4 px-5 py-5">
      {[0, 1, 2].map((group) => (
        <div key={group} className="space-y-3">
          <div className="h-4 w-40 animate-pulse rounded bg-muted" />
          {[0, 1].map((row) => (
            <div key={row} className="rounded-2xl border border-border/70 p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-4 w-48 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-64 animate-pulse rounded bg-muted" />
                </div>
                <div className="h-5 w-24 animate-pulse rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}

function MovementsFiltersPanel({
  id,
  params,
  accounts,
  categories,
  loading,
  status,
  onSubmit,
  onReset,
}: {
  id: string;
  params: URLSearchParams;
  accounts: Account[];
  categories: Category[];
  loading: boolean;
  status: "active" | "cancelled" | "all";
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onReset: () => void;
}) {
  return (
    <section id={id} className="rounded-[28px] border border-border/70 bg-card shadow-sm">
      <form className="grid gap-4 px-5 py-5 sm:grid-cols-2 xl:grid-cols-3" onSubmit={onSubmit} aria-label="Filtros de movimientos">
        <Filter label="Buscar" className="sm:col-span-2 xl:col-span-1">
          <input className={inputClass} name="q" defaultValue={params.get("q") ?? ""} placeholder="Descripción o nota" />
        </Filter>
        <Filter label="Desde">
          <input className={inputClass} type="date" name="from" defaultValue={params.get("from") ?? ""} />
        </Filter>
        <Filter label="Hasta">
          <input className={inputClass} type="date" name="to" defaultValue={params.get("to") ?? ""} />
        </Filter>
        <Filter label="Tipo">
          <select className={inputClass} name="type" defaultValue={params.get("type") ?? ""}>
            <option value="">Todos los tipos</option>
            <option value="income">Ingresos</option>
            <option value="expense">Gastos</option>
          </select>
        </Filter>
        <Filter label="Cuenta">
          <select className={inputClass} name="accountId" defaultValue={params.get("accountId") ?? ""}>
            <option value="">Todas las cuentas</option>
            {accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
          </select>
        </Filter>
        <Filter label="Categoría">
          <select className={inputClass} name="categoryId" defaultValue={params.get("categoryId") ?? ""}>
            <option value="">Todas las categorías</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </Filter>
        <Filter label="Estado">
          <select className={inputClass} name="status" defaultValue={status}>
            <option value="active">Activos</option>
            <option value="cancelled">Cancelados</option>
            <option value="all">Todos</option>
          </select>
        </Filter>
        <div className="flex flex-wrap items-end gap-2 sm:col-span-2 xl:col-span-3">
          <Button type="submit" disabled={loading}>Aplicar filtros</Button>
          <Button type="button" variant="ghost" onClick={onReset}>Limpiar</Button>
        </div>
      </form>
    </section>
  );
}

function groupMovementsByDay(items: MovementItem[]) {
  const groups = new Map<string, MovementItem[]>();
  for (const item of items) {
    const key = item.occurredAt.slice(0, 10);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return [...groups.entries()].map(([date, groupedItems]) => ({
    date,
    label: relativeDayLabel(date),
    items: groupedItems,
  }));
}

function relativeDayLabel(value: string): string {
  const target = new Date(`${value}T12:00:00`);
  const today = new Date();
  const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const startTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  const diff = Math.round((startToday.getTime() - startTarget.getTime()) / 86_400_000);
  if (diff === 0) return "Hoy";
  if (diff === 1) return "Ayer";
  return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric" }).format(target);
}

function formatTime(value: string): string {
  return new Intl.DateTimeFormat("es-MX", { hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

function MovementEditorDialog({
  editor,
  accounts,
  categories,
  onClose,
  onSaved,
}: {
  editor: MovementEditor;
  accounts: Account[];
  categories: Category[];
  onClose: () => void;
  onSaved: (values: FormState) => Promise<void>;
}) {
  const title =
    editor.mode === "edit"
      ? "Editar movimiento"
      : editor.mode === "duplicate"
        ? "Duplicar movimiento"
        : "Nuevo movimiento";

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-40 flex items-end bg-black/40 p-4 sm:items-center sm:justify-center"
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="movement-editor-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-background shadow-xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div>
            <h2 id="movement-editor-title" className="text-lg font-semibold text-foreground">
              {title}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {editor.mode === "create" && editor.seed > 0
                ? "Guardado. Captura el siguiente movimiento o cierra el diálogo."
                : "Los campos marcados con * son obligatorios."}
            </p>
          </div>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cerrar
          </Button>
        </header>

        <MovementForm
          mode={editor.mode}
          initial={editor.initial}
          movementId={editor.movementId}
          accounts={accounts}
          categories={categories}
          autoFocusAmount={editor.seed > 0}
          onCancel={onClose}
          onSaved={onSaved}
        />
      </div>
    </div>
  );
}

type MovementFormProps = {
  mode: FormMode;
  initial: FormState;
  movementId?: string;
  accounts: Account[];
  categories: Category[];
  autoFocusAmount: boolean;
  onCancel: () => void;
  onSaved: (values: FormState) => Promise<void>;
};

function MovementForm({ mode, initial, movementId, accounts, categories, autoFocusAmount, onCancel, onSaved }: MovementFormProps) {
  const [values, setValues] = React.useState(initial);
  const [errors, setErrors] = React.useState<MovementFieldError[]>([]);
  const [failure, setFailure] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const amountRef = React.useRef<HTMLInputElement>(null);
  const isEdit = mode === "edit";
  const availableCategories = categories.filter((category) => category.kind === values.type);
  const selectedCategory = categories.find((category) => category.id === values.categoryId);
  const errorOf = (field: string) => errors.find((error) => error.field === field)?.message;
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setValues((current) => ({ ...current, [key]: value }));

  // El formulario se remonta (key = seed) en cada reinicio, así que enfocar al montar
  // deja el cursor listo para el siguiente registro sin tocar el ratón.
  React.useEffect(() => {
    if (autoFocusAmount) amountRef.current?.focus();
  }, [autoFocusAmount]);

  function changeType(type: MovementType): void {
    const category = categories.find((item) => item.kind === type);
    setValues((current) => ({ ...current, type, categoryId: category?.id ?? "", subcategoryId: null }));
  }

  function changeAccount(accountId: string): void {
    const account = accounts.find((item) => item.id === accountId);
    setValues((current) => ({ ...current, accountId, currency: account?.currency ?? current.currency }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFailure(null);
    setErrors([]);
    if (values.occurredAt > todayInputValue()) {
      setErrors([{ field: "occurredAt", message: "La fecha no puede ser futura." }]);
      return;
    }
    const payload = toMovementPayload(values);
    if (!payload) {
      setFailure("Completa los campos obligatorios con valores válidos.");
      return;
    }
    setSaving(true);
    try {
      const url = isEdit ? `/api/movimientos/${movementId}` : "/api/movimientos";
      const response = await fetch(url, { method: isEdit ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const nextErrors = fieldErrors(body);
        if (nextErrors.length) setErrors(nextErrors);
        else setFailure(errorMessage(body, "No pudimos guardar el movimiento."));
        return;
      }
      await onSaved(values);
    } catch {
      setFailure("Error de red. Intenta de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)}>
      <div className="space-y-5 px-5 py-5">
        <FieldGroup>
          <Field label="Tipo" htmlFor="movement-type" required error={errorOf("type")}>
            <Select id="movement-type" value={values.type} onChange={(event) => changeType(event.target.value as MovementType)} invalid={Boolean(errorOf("type"))}>
              <option value="expense">Gasto</option>
              <option value="income">Ingreso</option>
            </Select>
          </Field>
          {/* La moneda la fija la cuenta (el backend rechaza cualquier otra), así que se muestra
              como sufijo en lugar de un campo que solo podría producir errores. */}
          <Field label="Monto" htmlFor="movement-amount" required error={errorOf("amount") ?? errorOf("currency")}>
            <TextInput ref={amountRef} id="movement-amount" type="number" min="0.01" step="0.01" inputMode="decimal" suffix={values.currency} value={values.amount} onChange={(event) => set("amount", event.target.value)} invalid={Boolean(errorOf("amount"))} />
          </Field>
        </FieldGroup>
        <FieldStack>
          <Field label="Cuenta" htmlFor="movement-account" required error={errorOf("accountId")}>
            <Select id="movement-account" value={values.accountId} onChange={(event) => changeAccount(event.target.value)} invalid={Boolean(errorOf("accountId"))}>
              <option value="">Selecciona una cuenta</option>
              {accounts.map((account) => <option key={account.id} value={account.id}>{account.name} · {account.currency}</option>)}
            </Select>
          </Field>
        </FieldStack>
        <FieldGroup>
          <Field label="Categoría" htmlFor="movement-category" required error={errorOf("categoryId")}>
            <Select id="movement-category" value={values.categoryId} onChange={(event) => setValues((current) => ({ ...current, categoryId: event.target.value, subcategoryId: null }))} invalid={Boolean(errorOf("categoryId"))}>
              <option value="">Selecciona una categoría</option>
              {availableCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </Select>
          </Field>
          <Field label="Subcategoría" htmlFor="movement-subcategory" optional error={errorOf("subcategoryId")}>
            <Select id="movement-subcategory" value={values.subcategoryId ?? ""} onChange={(event) => set("subcategoryId", event.target.value || null)} invalid={Boolean(errorOf("subcategoryId"))}>
              <option value="">Sin subcategoría</option>
              {selectedCategory?.subcategories.map((subcategory) => <option key={subcategory.id} value={subcategory.id}>{subcategory.name}</option>)}
            </Select>
          </Field>
        </FieldGroup>
        <FieldGroup>
          <Field label="Fecha" htmlFor="movement-date" required error={errorOf("occurredAt")}>
            <TextInput id="movement-date" type="date" max={todayInputValue()} value={values.occurredAt} onChange={(event) => set("occurredAt", event.target.value)} invalid={Boolean(errorOf("occurredAt"))} />
          </Field>
          <Field label="Descripción" htmlFor="movement-description" required error={errorOf("description")}>
            <TextInput id="movement-description" value={values.description} maxLength={160} onChange={(event) => set("description", event.target.value)} invalid={Boolean(errorOf("description"))} />
          </Field>
        </FieldGroup>
        <FieldStack>
          <Field label="Notas" htmlFor="movement-notes" optional error={errorOf("notes")}>
            <textarea id="movement-notes" className={cn(inputClass, "h-24 py-2")} maxLength={1000} value={values.notes ?? ""} onChange={(event) => set("notes", event.target.value || null)} aria-invalid={Boolean(errorOf("notes"))} />
          </Field>
        </FieldStack>
        {failure && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{failure}</p>}
      </div>
      <footer className="flex justify-end gap-2 border-t border-border/70 px-5 py-4">
        <Button type="button" variant="ghost" disabled={saving} onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
          {saving ? "Guardando..." : isEdit ? "Guardar cambios" : "Guardar movimiento"}
        </Button>
      </footer>
    </form>
  );
}

function CancelDialog({ item, onClose, onCancelled }: { item: MovementItem; onClose: () => void; onCancelled: () => Promise<void> }) {
  const ref = React.useRef<HTMLDialogElement>(null);
  const [reason, setReason] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  React.useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  async function submit(event: React.FormEvent): Promise<void> { event.preventDefault(); if (!reason.trim()) { setError("Indica el motivo de la cancelación."); return; } setSubmitting(true); setError(null); try { const response = await fetch(`/api/movimientos/${item.id}/cancel`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason }) }); const body: unknown = await response.json().catch(() => null); if (!response.ok) { setError(fieldErrors(body).find((item) => item.field === "reason")?.message ?? errorMessage(body, "No pudimos cancelar el movimiento.")); return; } await onCancelled(); } catch { setError("Error de red. Intenta de nuevo."); } finally { setSubmitting(false); } }
  // Backdrop click closes; keyboard users close via Escape (native dialog onCancel).
  // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
  return <dialog ref={ref} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }} className="w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border bg-card p-0 text-foreground shadow-xl backdrop:bg-black/50"><form onSubmit={(event) => void submit(event)}><div className="p-5"><h2 className="font-semibold">Cancelar movimiento</h2><p className="mt-2 text-sm text-muted-foreground">Cancelarás <strong className="text-foreground">{item.description}</strong> por {formatMoney(item.amount, item.currency)}. Se conservará el registro para trazabilidad.</p><label className="mt-5 flex flex-col gap-2 text-sm font-medium" htmlFor="cancellation-reason">Motivo de cancelación<textarea id="cancellation-reason" autoFocus className={cn(inputClass, "h-24 py-2", error && "border-destructive")} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? "cancellation-reason-error" : undefined} /></label>{error && <p id="cancellation-reason-error" role="alert" className="mt-2 text-sm text-destructive">{error}</p>}</div><footer className="flex justify-end gap-2 border-t border-border px-5 py-4"><Button type="button" variant="ghost" disabled={submitting} onClick={onClose}>Volver</Button><Button type="submit" variant="destructive" disabled={submitting}>{submitting ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <CircleX aria-hidden="true" />}Confirmar cancelación</Button></footer></form></dialog>;
}
