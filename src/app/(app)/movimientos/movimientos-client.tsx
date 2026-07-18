"use client";

import * as React from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarRange,
  CircleX,
  Copy,
  FilePlus2,
  Landmark,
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

type MovementSummary = {
  currency: string;
  income: number;
  expense: number;
  net: number;
};

type MovementResult = {
  items: MovementItem[];
  summary: MovementSummary[];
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

export function toMovementPayload(values: FormState): MovementInput | null {
  const amount = Number(values.amount);
  if (
    !values.occurredAt ||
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

const statusOptions = [
  ["active", "Activos"],
  ["cancelled", "Cancelados"],
  ["all", "Todos"],
] as const;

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
  const [form, setForm] = React.useState<{ mode: FormMode; item?: MovementItem } | null>(null);
  const [cancelling, setCancelling] = React.useState<MovementItem | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);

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
      const next = payload as { items: MovementItem[]; summary: MovementSummary[]; pagination: { nextCursor: string | null } };
      setData((current) =>
        append
          ? { ...next, items: [...current.items, ...next.items] }
          : next,
      );
    } catch {
      setError("Error de red. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  function updateQuery(
    next: URLSearchParams,
    options?: { append?: boolean },
  ): void {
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
    setMobileFiltersOpen(false);
  }

  function resetFilters(): void {
    const nextQuery = createDefaultMovementListSearchParams().toString();
    setQuery(nextQuery);
    router.replace(`/movimientos?${nextQuery}`, { scroll: false });
    void load(nextQuery);
    setMobileFiltersOpen(false);
  }

  async function refreshAfterMutation(message: string): Promise<void> {
    await load(query);
    router.refresh();
    setNotice(message);
  }

  const params = React.useMemo(() => new URLSearchParams(query), [query]);
  const status = (params.get("status") as "active" | "cancelled" | "all" | null) ?? "active";
  const hasAdvancedFilters = Boolean(
    params.get("from") ||
      params.get("to") ||
      params.get("type") ||
      params.get("accountId") ||
      params.get("categoryId"),
  );
  const [filtersOpen, setFiltersOpen] = React.useState(hasAdvancedFilters);
  const defaults = React.useMemo(() => createDefaultMovementListSearchParams(), []);
  const defaultFrom = defaults.get("from") ?? "";
  const defaultTo = defaults.get("to") ?? "";
  const loadedSummary = React.useMemo(() => {
    const currencies = [...new Set([...data.summary.map((item) => item.currency), ...data.items.map((item) => item.currency)])];
    return {
      total: data.items.length,
      active: data.items.filter((item) => item.status === "active").length,
      cancelled: data.items.filter((item) => item.status === "cancelled").length,
      currencies,
    };
  }, [data.items, data.summary]);
  const summaryByCurrency = React.useMemo(
    () => new Map(data.summary.map((item) => [item.currency, item])),
    [data.summary],
  );
  const dayGroups = React.useMemo(() => groupMovementsByDay(data.items), [data.items]);
  const periodPreset = resolvePeriodPreset(params, defaultFrom, defaultTo);
  const periodLabel = describePeriod(params, defaultFrom, defaultTo);
  const hasNarrowingFilters = Boolean(
    params.get("q") ||
      params.get("type") ||
      params.get("accountId") ||
      params.get("categoryId") ||
      (params.get("from") ?? defaultFrom) !== defaultFrom ||
      (params.get("to") ?? defaultTo) !== defaultTo ||
      status !== "active",
  );
  const activeChips = buildActiveFilterChips({ params, accounts, categories, defaultFrom, defaultTo, status });

  function applyStatusFilter(nextStatus: "active" | "cancelled" | "all"): void {
    const next = new URLSearchParams(query);
    next.set("status", nextStatus);
    updateQuery(next);
  }

  function applyPeriodPreset(preset: "current" | "previous"): void {
    const next = new URLSearchParams(query);
    const period = periodRange(preset);
    next.set("from", period.from);
    next.set("to", period.to);
    updateQuery(next);
  }

  function clearChip(key: string): void {
    const next = new URLSearchParams(query);
    if (key === "period") {
      next.set("from", defaultFrom);
      next.set("to", defaultTo);
    } else {
      next.delete(key);
    }
    updateQuery(next);
  }

  return (
    <AppShellView
      title="Movimientos"
      description="Registra ingresos y gastos, y revisa su impacto en el periodo seleccionado."
    >
      <section className="space-y-4" aria-busy={loading}>
        <MovementsHero
          periodLabel={periodLabel}
          totalVisible={loadedSummary.total}
          status={status}
          preset={periodPreset}
          onCreate={() => setForm({ mode: "create" })}
          onStatusChange={applyStatusFilter}
          onPresetChange={applyPeriodPreset}
          onToggleDesktopFilters={() => setFiltersOpen((current) => !current)}
          onOpenMobileFilters={() => setMobileFiltersOpen(true)}
          desktopFiltersOpen={filtersOpen}
        />

        <MovementSummaryCards summary={data.summary} totalVisible={loadedSummary.total} />

        <MovementsActiveChips
          chips={activeChips}
          onRemove={clearChip}
          onClearAll={resetFilters}
        />

        <section className={cn("grid gap-4", filtersOpen ? "xl:grid-cols-[minmax(0,1fr)_320px]" : "xl:grid-cols-1")}>
          <div className="space-y-4">
            <section className="overflow-hidden rounded-[28px] border border-border/70 bg-card shadow-sm">
              {error ? (
                <section role="alert" className="border-b border-destructive/30 bg-destructive/10 px-5 py-5 text-sm">
                  <p className="font-semibold">No pudimos mostrar los movimientos</p>
                  <p className="mt-1 text-muted-foreground">{error}</p>
                  <Button className="mt-4" variant="outline" onClick={() => void load(query)}>Reintentar</Button>
                </section>
              ) : null}

              {loading && data.items.length === 0 ? (
                <MovementsFeedSkeleton />
              ) : data.items.length === 0 && !loading ? (
                <EmptyState
                  hasFilters={hasNarrowingFilters}
                  onCreate={() => setForm({ mode: "create" })}
                  onClearFilters={resetFilters}
                />
              ) : (
                <>
                  <MovementsFeed
                    groups={dayGroups}
                    summaryByCurrency={summaryByCurrency}
                    onEdit={(item) => setForm({ mode: "edit", item })}
                    onDuplicate={(item) => setForm({ mode: "duplicate", item })}
                    onCancel={setCancelling}
                  />

                  {data.pagination.nextCursor ? (
                    <div className="border-t border-border/70 px-5 py-4">
                      <div className="flex justify-center">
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
                    </div>
                  ) : null}
                </>
              )}
            </section>
          </div>

          {filtersOpen ? (
            <aside className="hidden xl:block">
              <MovementsFiltersPanel
                params={params}
                accounts={accounts}
                categories={categories}
                loading={loading}
                status={status}
                totalVisible={loadedSummary.total}
                onSubmit={applyFilters}
                onReset={resetFilters}
              />
            </aside>
          ) : null}
        </section>
      </section>

      <MobileFiltersSheet
        open={mobileFiltersOpen}
        params={params}
        accounts={accounts}
        categories={categories}
        loading={loading}
        status={status}
        totalVisible={loadedSummary.total}
        onClose={() => setMobileFiltersOpen(false)}
        onSubmit={applyFilters}
        onReset={resetFilters}
      />

      {form && (
        <MovementForm
          mode={form.mode}
          initial={form.item ? formFromMovement(form.item) : createDefaultMovementForm(accounts, categories)}
          movementId={form.item?.id}
          accounts={accounts}
          categories={categories}
          onClose={() => setForm(null)}
          onSaved={async () => {
            setForm(null);
            await refreshAfterMutation(form.mode === "edit" ? "Movimiento actualizado." : "Movimiento guardado.");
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

      {notice && <Popup variant="success" title="Listo" autoClose={3000} onClose={() => setNotice(null)}>{notice}</Popup>}
    </AppShellView>
  );
}

function Filter({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return <label className={cn("flex min-w-0 flex-col gap-1.5 text-xs font-medium text-muted-foreground", className)}>{label}{children}</label>;
}

function MovementsHero({
  periodLabel,
  totalVisible,
  status,
  preset,
  onCreate,
  onStatusChange,
  onPresetChange,
  onToggleDesktopFilters,
  onOpenMobileFilters,
  desktopFiltersOpen,
}: {
  periodLabel: string;
  totalVisible: number;
  status: "active" | "cancelled" | "all";
  preset: "current" | "previous" | "custom";
  onCreate: () => void;
  onStatusChange: (status: "active" | "cancelled" | "all") => void;
  onPresetChange: (preset: "current" | "previous") => void;
  onToggleDesktopFilters: () => void;
  onOpenMobileFilters: () => void;
  desktopFiltersOpen: boolean;
}) {
  return (
    <section className="overflow-hidden rounded-[30px] border border-border/70 bg-card shadow-sm">
      <div className="relative bg-[radial-gradient(circle_at_top_left,hsl(var(--primary)/0.12),transparent_35%),linear-gradient(135deg,hsl(var(--muted)/0.6),transparent)] px-5 py-5 sm:px-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/80 px-3 py-1 text-[0.72rem] font-medium uppercase tracking-[0.22em] text-muted-foreground backdrop-blur">
                <CalendarRange className="size-3.5 text-primary" aria-hidden="true" />
                {periodLabel}
              </div>
              <div>
                <h2 className="text-[1.85rem] font-semibold tracking-tight text-foreground sm:text-[2.15rem]">
                  Revisa este periodo de un vistazo.
                </h2>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-muted-foreground">
                  {totalVisible === 0
                    ? "Aún no hay movimientos visibles en este corte."
                    : `${totalVisible} movimiento${totalVisible === 1 ? "" : "s"} visible${totalVisible === 1 ? "" : "s"} para revisar, editar o duplicar sin perder contexto.`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 xl:justify-end">
              <Button type="button" variant="outline" className="xl:hidden" onClick={onOpenMobileFilters}>
                <SlidersHorizontal aria-hidden="true" />
                Filtrar
              </Button>
              <Button type="button" variant="outline" className="hidden xl:inline-flex" onClick={onToggleDesktopFilters}>
                <SlidersHorizontal aria-hidden="true" />
                {desktopFiltersOpen ? "Ocultar panel" : "Mostrar panel"}
              </Button>
              <Button type="button" onClick={onCreate}>
                <FilePlus2 aria-hidden="true" />
                Nuevo movimiento
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-border/60 pt-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <PeriodShortcut label="Este mes" active={preset === "current"} onClick={() => onPresetChange("current")} />
              <PeriodShortcut label="Mes anterior" active={preset === "previous"} onClick={() => onPresetChange("previous")} />
              <PeriodShortcut label="Personalizado" active={preset === "custom"} disabled />
            </div>
            <div className="flex flex-wrap gap-2">
              {statusOptions.map(([value, label]) => (
                <Button
                  key={value}
                  type="button"
                  variant={status === value ? "default" : "outline"}
                  size="sm"
                  onClick={() => onStatusChange(value)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function PeriodShortcut({
  label,
  active,
  disabled,
  onClick,
}: {
  label: string;
  active: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <Button
      type="button"
      variant={active ? "secondary" : "ghost"}
      size="sm"
      disabled={disabled}
      onClick={onClick}
    >
      {label}
    </Button>
  );
}

function MovementSummaryCards({
  summary,
  totalVisible,
}: {
  summary: MovementSummary[];
  totalVisible: number;
}) {
  if (summary.length === 0) {
    return <section className="rounded-2xl border border-dashed border-border bg-muted/30 p-5 text-sm text-muted-foreground">Aún no hay movimientos activos en este periodo.</section>;
  }
  return (
    <section
      className="grid gap-3 rounded-[28px] border border-border/70 bg-card p-4 shadow-sm lg:grid-cols-[minmax(0,180px)_minmax(0,1fr)]"
      aria-label="Resumen del periodo"
    >
      <div className="rounded-[22px] border border-border/60 bg-muted/20 px-4 py-3">
        <p className="text-[0.7rem] font-medium uppercase tracking-[0.18em] text-muted-foreground">Visibles</p>
        <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground">{totalVisible}</p>
        <p className="mt-1 text-sm text-muted-foreground">en el periodo y estado actual</p>
      </div>

      <div className="grid gap-3 xl:grid-cols-2">
      {summary.map((item) => (
        <div key={item.currency} className="rounded-[22px] border border-border/60 bg-background/80 px-4 py-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-[0.72rem] font-medium uppercase tracking-[0.18em] text-muted-foreground">{item.currency}</p>
              <p className="mt-1 text-sm text-muted-foreground">Balance visible del corte</p>
            </div>
            <p className={cn("text-lg font-semibold tabular-nums", item.net < 0 ? "text-rose-700 dark:text-rose-400" : "text-emerald-700 dark:text-emerald-400")}>
              {formatMoney(item.net, item.currency)}
            </p>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border/50 pt-3">
            <SummaryValue label="Ingresos" value={item.income} currency={item.currency} tone="income" />
            <SummaryValue label="Gastos" value={item.expense} currency={item.currency} tone="expense" />
          </div>
        </div>
      ))}
      </div>
    </section>
  );
}

function SummaryValue({ label, value, currency, tone }: { label: string; value: number; currency: string; tone: "income" | "expense" }) {
  const Icon = tone === "income" ? ArrowUpRight : ArrowDownRight;
  return <div className="min-w-0 rounded-2xl bg-muted/30 px-3 py-2.5"><div className={cn("flex items-center gap-1 text-xs font-medium", tone === "income" ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400")}><Icon className="size-3.5" aria-hidden="true" />{label}</div><p className="mt-1 truncate text-sm font-semibold tabular-nums">{formatMoney(value, currency)}</p></div>;
}

function MovementsActiveChips({
  chips,
  onRemove,
  onClearAll,
}: {
  chips: Array<{ key: string; label: string }>;
  onRemove: (key: string) => void;
  onClearAll: () => void;
}) {
  if (chips.length === 0) return null;
  return (
    <section className="flex flex-wrap items-center gap-2 rounded-2xl border border-border/70 bg-card px-4 py-3 shadow-sm">
      <span className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">Filtros activos</span>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1 text-sm text-foreground transition hover:bg-muted"
          onClick={() => onRemove(chip.key)}
        >
          {chip.label}
          <CircleX className="size-3.5 text-muted-foreground" aria-hidden="true" />
        </button>
      ))}
      <Button type="button" variant="ghost" size="sm" onClick={onClearAll}>
        Limpiar todo
      </Button>
    </section>
  );
}

function MovementsFeed({
  groups,
  summaryByCurrency,
  onEdit,
  onDuplicate,
  onCancel,
}: {
  groups: Array<{ date: string; label: string; items: MovementItem[] }>;
  summaryByCurrency: Map<string, MovementSummary>;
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
            summaryByCurrency={summaryByCurrency}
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
  summaryByCurrency,
  onEdit,
  onDuplicate,
  onCancel,
}: {
  group: { date: string; label: string; items: MovementItem[] };
  summaryByCurrency: Map<string, MovementSummary>;
  onEdit: (item: MovementItem) => void;
  onDuplicate: (item: MovementItem) => void;
  onCancel: (item: MovementItem) => void;
}) {
  return (
    <section>
      <div className="sticky top-0 z-10 border-b border-border/60 bg-card/95 px-5 py-3 backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground">{group.label}</h3>
            <p className="text-xs text-muted-foreground">{group.items.length} movimiento{group.items.length === 1 ? "" : "s"}</p>
          </div>
          <div className="hidden items-center gap-2 md:flex">
            {[...new Set(group.items.map((item) => item.currency))].map((currency) => {
              const totals = summaryByCurrency.get(currency);
              if (!totals) return null;
              return (
                <span key={currency} className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                  {currency} · {formatMoney(totals.net, currency)}
                </span>
              );
            })}
          </div>
        </div>
      </div>
      <div className="divide-y divide-border/70">
        {group.items.map((item) => (
          <MovementRow
            key={item.id}
            item={item}
            onEdit={onEdit}
            onDuplicate={onDuplicate}
            onCancel={onCancel}
          />
        ))}
      </div>
    </section>
  );
}

function MovementRow({ item, onEdit, onDuplicate, onCancel }: { item: MovementItem; onEdit: (item: MovementItem) => void; onDuplicate: (item: MovementItem) => void; onCancel: (item: MovementItem) => void }) {
  return (
    <article className={cn("px-5 py-4 transition-colors hover:bg-muted/20", item.status === "cancelled" && "bg-muted/20 text-muted-foreground")}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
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
              <div className="hidden md:block">
                <ActionsMenu item={item} onEdit={onEdit} onDuplicate={onDuplicate} onCancel={onCancel} />
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 md:hidden">
            <Button type="button" variant="ghost" size="sm" onClick={() => onEdit(item)} disabled={item.status !== "active"}>
              <Pencil aria-hidden="true" />
              Editar
            </Button>
            <ActionsMenu item={item} onEdit={onEdit} onDuplicate={onDuplicate} onCancel={onCancel} />
          </div>
        </div>
      </div>
    </article>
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
  return <section className="flex flex-col items-center px-5 py-16 text-center"><ReceiptText className="size-8 text-muted-foreground" aria-hidden="true" /><h2 className="mt-4 font-semibold">{hasFilters ? "No encontramos movimientos con este filtro" : "Aún no tienes movimientos en este periodo"}</h2><p className="mt-1 max-w-md text-sm text-muted-foreground">{hasFilters ? "Ajusta o limpia los filtros para volver a un rango más amplio." : "Registra el primero para empezar a revisar ingresos, gastos y el neto del mes desde aquí."}</p><div className="mt-5 flex flex-wrap justify-center gap-2"><Button onClick={onCreate}><FilePlus2 aria-hidden="true" />Registrar movimiento</Button>{hasFilters ? <Button variant="outline" onClick={onClearFilters}>Limpiar filtros</Button> : null}</div></section>;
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
  params,
  accounts,
  categories,
  loading,
  status,
  totalVisible,
  onSubmit,
  onReset,
}: {
  params: URLSearchParams;
  accounts: Account[];
  categories: Category[];
  loading: boolean;
  status: "active" | "cancelled" | "all";
  totalVisible: number;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onReset: () => void;
}) {
  return (
    <section className="space-y-4">
      <section className="rounded-[28px] border border-border/70 bg-card shadow-sm">
        <div className="border-b border-border/70 px-5 py-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />
            <h2 className="font-semibold text-foreground">Filtros</h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">Ajusta periodo, cuenta, tipo o categoría sin perder el contexto del listado.</p>
        </div>
        <form className="space-y-4 px-5 py-4" onSubmit={onSubmit} aria-label="Filtros de movimientos">
          <input type="hidden" name="status" value={status} />
          <Filter label="Buscar">
            <input className={inputClass} name="q" defaultValue={params.get("q") ?? ""} placeholder="Descripción o nota" />
          </Filter>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
            <Filter label="Desde">
              <input className={inputClass} type="date" name="from" defaultValue={params.get("from") ?? ""} />
            </Filter>
            <Filter label="Hasta">
              <input className={inputClass} type="date" name="to" defaultValue={params.get("to") ?? ""} />
            </Filter>
          </div>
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
          <div className="flex flex-wrap gap-2 pt-1">
            <Button type="submit" disabled={loading}>Aplicar filtros</Button>
            <Button type="button" variant="ghost" onClick={onReset}>Limpiar</Button>
          </div>
        </form>
      </section>

      <section className="rounded-[28px] border border-border/70 bg-card p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Landmark className="size-4 text-primary" aria-hidden="true" />
          <h2 className="font-semibold text-foreground">Contexto</h2>
        </div>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Visibles</dt>
            <dd className="font-medium text-foreground">{totalVisible}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Estado</dt>
            <dd className="font-medium capitalize text-foreground">{status === "all" ? "Todos" : status === "active" ? "Activos" : "Cancelados"}</dd>
          </div>
        </dl>
      </section>
    </section>
  );
}

function MobileFiltersSheet({
  open,
  params,
  accounts,
  categories,
  loading,
  status,
  totalVisible,
  onClose,
  onSubmit,
  onReset,
}: {
  open: boolean;
  params: URLSearchParams;
  accounts: Account[];
  categories: Category[];
  loading: boolean;
  status: "active" | "cancelled" | "all";
  totalVisible: number;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onReset: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/50 xl:hidden" role="presentation" onClick={onClose}>
      <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-[28px] border border-border bg-card p-4 shadow-xl" onClick={(event) => event.stopPropagation()}>
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-muted" />
        <div className="mb-4 flex items-start justify-between gap-3 px-1">
          <div>
            <h2 className="font-semibold text-foreground">Filtros</h2>
            <p className="mt-1 text-sm text-muted-foreground">{totalVisible} movimiento{totalVisible === 1 ? "" : "s"} visible{totalVisible === 1 ? "" : "s"} con esta selección.</p>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>Cerrar</Button>
        </div>
        <MovementsFiltersPanel
          params={params}
          accounts={accounts}
          categories={categories}
          loading={loading}
          status={status}
          totalVisible={totalVisible}
          onSubmit={onSubmit}
          onReset={onReset}
        />
      </div>
    </div>
  );
}

function buildActiveFilterChips({
  params,
  accounts,
  categories,
  defaultFrom,
  defaultTo,
  status,
}: {
  params: URLSearchParams;
  accounts: Account[];
  categories: Category[];
  defaultFrom: string;
  defaultTo: string;
  status: "active" | "cancelled" | "all";
}) {
  const chips: Array<{ key: string; label: string }> = [];
  const q = params.get("q");
  const type = params.get("type");
  const accountId = params.get("accountId");
  const categoryId = params.get("categoryId");
  const from = params.get("from") ?? defaultFrom;
  const to = params.get("to") ?? defaultTo;
  if (q) chips.push({ key: "q", label: `Buscar: ${q}` });
  if (type) chips.push({ key: "type", label: type === "income" ? "Ingresos" : "Gastos" });
  if (accountId) chips.push({ key: "accountId", label: accounts.find((account) => account.id === accountId)?.name ?? "Cuenta" });
  if (categoryId) chips.push({ key: "categoryId", label: categories.find((category) => category.id === categoryId)?.name ?? "Categoría" });
  if (from !== defaultFrom || to !== defaultTo) chips.push({ key: "period", label: `${shortDate(from)} → ${shortDate(to)}` });
  if (status !== "active") chips.push({ key: "status", label: status === "all" ? "Todos" : "Cancelados" });
  return chips;
}

function resolvePeriodPreset(params: URLSearchParams, defaultFrom: string, defaultTo: string): "current" | "previous" | "custom" {
  const from = params.get("from") ?? defaultFrom;
  const to = params.get("to") ?? defaultTo;
  const previous = periodRange("previous");
  if (from === defaultFrom && to === defaultTo) return "current";
  if (from === previous.from && to === previous.to) return "previous";
  return "custom";
}

function periodRange(preset: "current" | "previous") {
  const base = new Date();
  const anchor = new Date(base.getFullYear(), base.getMonth() + (preset === "previous" ? -1 : 0), 1);
  return {
    from: toDateInput(anchor),
    to: toDateInput(new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0)),
  };
}

function describePeriod(params: URLSearchParams, defaultFrom: string, defaultTo: string): string {
  const from = params.get("from") ?? defaultFrom;
  const to = params.get("to") ?? defaultTo;
  const current = periodRange("current");
  const previous = periodRange("previous");
  if (from === current.from && to === current.to) return `${monthLabel(from)} · periodo activo`;
  if (from === previous.from && to === previous.to) return `${monthLabel(from)} · periodo comparativo`;
  if (from.slice(0, 7) === to.slice(0, 7)) return `${monthLabel(from)} · rango personalizado`;
  return `${shortDate(from)} → ${shortDate(to)}`;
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

function monthLabel(value: string): string {
  return new Intl.DateTimeFormat("es-MX", { month: "long", year: "numeric" }).format(new Date(`${value}T12:00:00`));
}

function shortDate(value: string): string {
  return new Intl.DateTimeFormat("es-MX", { day: "2-digit", month: "short" }).format(new Date(`${value}T12:00:00`));
}

function toDateInput(value: Date): string {
  return [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, "0"),
    String(value.getDate()).padStart(2, "0"),
  ].join("-");
}

type MovementFormProps = { mode: FormMode; initial: FormState; movementId?: string; accounts: Account[]; categories: Category[]; onClose: () => void; onSaved: () => Promise<void> };

function MovementForm({ mode, initial, movementId, accounts, categories, onClose, onSaved }: MovementFormProps) {
  const [values, setValues] = React.useState(initial);
  const [errors, setErrors] = React.useState<MovementFieldError[]>([]);
  const [failure, setFailure] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const isEdit = mode === "edit";
  const availableCategories = categories.filter((category) => category.kind === values.type);
  const selectedCategory = categories.find((category) => category.id === values.categoryId);
  const errorOf = (field: string) => errors.find((error) => error.field === field)?.message;
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setValues((current) => ({ ...current, [key]: value }));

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
      await onSaved();
    } catch {
      setFailure("Error de red. Intenta de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  return <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4 sm:p-8" role="presentation"><div className="mx-auto max-w-2xl rounded-2xl border border-border bg-card shadow-xl"><form onSubmit={(event) => void submit(event)}><header className="flex items-start justify-between gap-4 border-b border-border px-5 py-4"><div><h2 className="font-semibold">{isEdit ? "Editar movimiento" : mode === "duplicate" ? "Duplicar movimiento" : "Nuevo movimiento"}</h2><p className="mt-1 text-sm text-muted-foreground">Los campos marcados con * son obligatorios.</p></div><Button type="button" variant="ghost" onClick={onClose}>Cerrar</Button></header><div className="space-y-5 p-5"><FieldGroup><Field label="Tipo" htmlFor="movement-type" required error={errorOf("type")}><Select id="movement-type" value={values.type} onChange={(event) => changeType(event.target.value as MovementType)} invalid={Boolean(errorOf("type"))}><option value="expense">Gasto</option><option value="income">Ingreso</option></Select></Field><Field label="Monto" htmlFor="movement-amount" required error={errorOf("amount")}><TextInput id="movement-amount" type="number" min="0.01" step="0.01" inputMode="decimal" value={values.amount} onChange={(event) => set("amount", event.target.value)} invalid={Boolean(errorOf("amount"))} /></Field></FieldGroup><FieldGroup><Field label="Cuenta" htmlFor="movement-account" required error={errorOf("accountId")}><Select id="movement-account" value={values.accountId} onChange={(event) => changeAccount(event.target.value)} invalid={Boolean(errorOf("accountId"))}><option value="">Selecciona una cuenta</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name} · {account.currency}</option>)}</Select></Field><Field label="Moneda" htmlFor="movement-currency" required error={errorOf("currency")}><TextInput id="movement-currency" value={values.currency} maxLength={3} onChange={(event) => set("currency", event.target.value.toUpperCase())} invalid={Boolean(errorOf("currency"))} /></Field></FieldGroup><FieldGroup><Field label="Categoría" htmlFor="movement-category" required error={errorOf("categoryId")}><Select id="movement-category" value={values.categoryId} onChange={(event) => setValues((current) => ({ ...current, categoryId: event.target.value, subcategoryId: null }))} invalid={Boolean(errorOf("categoryId"))}><option value="">Selecciona una categoría</option>{availableCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</Select></Field><Field label="Subcategoría" htmlFor="movement-subcategory" optional error={errorOf("subcategoryId")}><Select id="movement-subcategory" value={values.subcategoryId ?? ""} onChange={(event) => set("subcategoryId", event.target.value || null)} invalid={Boolean(errorOf("subcategoryId"))}><option value="">Sin subcategoría</option>{selectedCategory?.subcategories.map((subcategory) => <option key={subcategory.id} value={subcategory.id}>{subcategory.name}</option>)}</Select></Field></FieldGroup><FieldGroup><Field label="Fecha" htmlFor="movement-date" required error={errorOf("occurredAt")}><TextInput id="movement-date" type="date" value={values.occurredAt} onChange={(event) => set("occurredAt", event.target.value)} invalid={Boolean(errorOf("occurredAt"))} /></Field><Field label="Descripción" htmlFor="movement-description" required error={errorOf("description")}><TextInput id="movement-description" value={values.description} maxLength={160} onChange={(event) => set("description", event.target.value)} invalid={Boolean(errorOf("description"))} /></Field></FieldGroup><FieldStack><Field label="Notas" htmlFor="movement-notes" optional error={errorOf("notes")}><textarea id="movement-notes" className={cn(inputClass, "h-24 py-2")} maxLength={1000} value={values.notes ?? ""} onChange={(event) => set("notes", event.target.value || null)} aria-invalid={Boolean(errorOf("notes"))} /></Field></FieldStack>{failure && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{failure}</p>}</div><footer className="flex justify-end gap-2 border-t border-border px-5 py-4"><Button type="button" variant="ghost" disabled={saving} onClick={onClose}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}{saving ? "Guardando..." : "Guardar movimiento"}</Button></footer></form></div></div>;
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
  return <dialog ref={ref} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }} className="w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border bg-card p-0 text-foreground shadow-xl backdrop:bg-black/50"><form onSubmit={(event) => void submit(event)}><div className="p-5"><h2 className="font-semibold">Cancelar movimiento</h2><p className="mt-2 text-sm text-muted-foreground">Cancelarás <strong className="text-foreground">{item.description}</strong> por {formatMoney(item.amount, item.currency)}. Se conservará el registro, pero dejará de contar en el resumen.</p><label className="mt-5 flex flex-col gap-2 text-sm font-medium" htmlFor="cancellation-reason">Motivo de cancelación<textarea id="cancellation-reason" autoFocus className={cn(inputClass, "h-24 py-2", error && "border-destructive")} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? "cancellation-reason-error" : undefined} /></label>{error && <p id="cancellation-reason-error" role="alert" className="mt-2 text-sm text-destructive">{error}</p>}</div><footer className="flex justify-end gap-2 border-t border-border px-5 py-4"><Button type="button" variant="ghost" disabled={submitting} onClick={onClose}>Volver</Button><Button type="submit" variant="destructive" disabled={submitting}>{submitting ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : <CircleX aria-hidden="true" />}Confirmar cancelación</Button></footer></form></dialog>;
}
