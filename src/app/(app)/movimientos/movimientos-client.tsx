"use client";

import * as React from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CircleX,
  Copy,
  FilePlus2,
  LoaderCircle,
  Pencil,
  ReceiptText,
} from "lucide-react";
import { useRouter } from "next/navigation";

import { Field, FieldGroup, FieldStack, Select, TextInput } from "@/app/wizard/components/field";
import { AppShellView } from "@/components/app-shell/app-shell-view";
import { Button } from "@/components/ui/button";
import { Popup } from "@/components/ui/popup";
import type { MovementFieldError, MovementInput, MovementType } from "@/lib/finance/domain/movement";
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

  function applyFilters(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const next = queryWith(event.currentTarget);
    const nextQuery = next.toString();
    setQuery(nextQuery);
    router.replace(`/movimientos?${nextQuery}`);
    void load(nextQuery);
  }

  function resetFilters(): void {
    const nextQuery = "status=active";
    setQuery(nextQuery);
    router.replace(`/movimientos?${nextQuery}`);
    void load(nextQuery);
  }

  async function refreshAfterMutation(message: string): Promise<void> {
    await load(query);
    router.refresh();
    setNotice(message);
  }

  const params = new URLSearchParams(query);

  return (
    <AppShellView
      title="Movimientos"
      description="Registra ingresos y gastos, y revisa su impacto en el periodo seleccionado."
    >
      <div className="flex flex-col gap-6" aria-busy={loading}>
        <MovementSummaryCards summary={data.summary} />

        <form
          className="rounded-2xl border border-border bg-card p-4 shadow-sm"
          onSubmit={applyFilters}
          aria-label="Filtros de movimientos"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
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
          </div>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <Filter label="Estado" className="min-w-40 flex-1 sm:flex-none">
              <select className={inputClass} name="status" defaultValue={params.get("status") ?? "active"}>
                <option value="active">Activos</option>
                <option value="cancelled">Cancelados</option>
                <option value="all">Todos</option>
              </select>
            </Filter>
            <Filter label="Buscar" className="min-w-48 flex-[2]">
              <input className={inputClass} name="q" defaultValue={params.get("q") ?? ""} placeholder="Descripción o nota" />
            </Filter>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={resetFilters}>Limpiar</Button>
              <Button type="submit" disabled={loading}>Aplicar filtros</Button>
              <Button type="button" onClick={() => setForm({ mode: "create" })}>
                <FilePlus2 aria-hidden="true" />
                Nuevo movimiento
              </Button>
            </div>
          </div>
        </form>

        {error ? (
          <section role="alert" className="rounded-2xl border border-destructive/40 bg-destructive/10 p-5 text-sm">
            <p className="font-semibold">No pudimos mostrar los movimientos</p>
            <p className="mt-1 text-muted-foreground">{error}</p>
            <Button className="mt-4" variant="outline" onClick={() => void load(query)}>Reintentar</Button>
          </section>
        ) : data.items.length === 0 && !loading ? (
          <EmptyState onCreate={() => setForm({ mode: "create" })} />
        ) : (
          <MovementList
            items={data.items}
            onEdit={(item) => setForm({ mode: "edit", item })}
            onDuplicate={(item) => setForm({ mode: "duplicate", item })}
            onCancel={setCancelling}
          />
        )}

        {data.pagination.nextCursor && !error && (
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
        )}
      </div>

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

function MovementSummaryCards({ summary }: { summary: MovementSummary[] }) {
  if (summary.length === 0) {
    return <section className="rounded-2xl border border-dashed border-border bg-muted/30 p-5 text-sm text-muted-foreground">Aún no hay movimientos activos en este periodo.</section>;
  }
  return (
    <section className="grid gap-3 lg:grid-cols-3" aria-label="Resumen del periodo">
      {summary.map((item) => (
        <div key={item.currency} className="grid grid-cols-3 gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
          <SummaryValue label="Ingresos" value={item.income} currency={item.currency} tone="income" />
          <SummaryValue label="Gastos" value={item.expense} currency={item.currency} tone="expense" />
          <SummaryValue label="Neto" value={item.net} currency={item.currency} tone={item.net < 0 ? "expense" : "income"} />
        </div>
      ))}
    </section>
  );
}

function SummaryValue({ label, value, currency, tone }: { label: string; value: number; currency: string; tone: "income" | "expense" }) {
  const Icon = tone === "income" ? ArrowUpRight : ArrowDownRight;
  return <div className="min-w-0"><div className={cn("flex items-center gap-1 text-xs font-medium", tone === "income" ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400")}><Icon className="size-3.5" aria-hidden="true" />{label}</div><p className="mt-1 truncate text-sm font-semibold tabular-nums">{formatMoney(value, currency)}</p></div>;
}

function MovementList({ items, onEdit, onDuplicate, onCancel }: { items: MovementItem[]; onEdit: (item: MovementItem) => void; onDuplicate: (item: MovementItem) => void; onCancel: (item: MovementItem) => void }) {
  return <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"><div className="border-b border-border px-5 py-4"><h2 className="font-semibold">Registro</h2><p className="text-sm text-muted-foreground">Los movimientos cancelados se conservan para trazabilidad.</p></div><div className="hidden overflow-x-auto md:block"><table className="w-full text-left text-sm"><thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><tr><th className="px-5 py-3">Fecha</th><th className="px-5 py-3">Detalle</th><th className="px-5 py-3">Cuenta</th><th className="px-5 py-3">Estado</th><th className="px-5 py-3 text-right">Monto</th><th className="px-5 py-3"><span className="sr-only">Acciones</span></th></tr></thead><tbody>{items.map((item) => <MovementRow key={item.id} item={item} onEdit={onEdit} onDuplicate={onDuplicate} onCancel={onCancel} />)}</tbody></table></div><div className="divide-y divide-border md:hidden">{items.map((item) => <MovementCard key={item.id} item={item} onEdit={onEdit} onDuplicate={onDuplicate} onCancel={onCancel} />)}</div></section>;
}

function MovementRow({ item, onEdit, onDuplicate, onCancel }: { item: MovementItem; onEdit: (item: MovementItem) => void; onDuplicate: (item: MovementItem) => void; onCancel: (item: MovementItem) => void }) {
  return <tr className={cn("border-b border-border last:border-0", item.status === "cancelled" && "bg-muted/20 text-muted-foreground")}><td className="whitespace-nowrap px-5 py-4">{formatDate(item.occurredAt)}</td><td className="px-5 py-4"><p className="font-medium text-foreground">{item.description}</p><p className="mt-0.5 text-xs">{item.categoryName}{item.subcategoryName ? ` · ${item.subcategoryName}` : ""}</p></td><td className="px-5 py-4">{item.accountName}</td><td className="px-5 py-4"><StatusBadge item={item} /></td><td className={cn("px-5 py-4 text-right font-semibold tabular-nums", item.type === "income" ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400")}>{item.type === "income" ? "+" : "−"}{formatMoney(item.amount, item.currency)}</td><td className="px-5 py-4"><Actions item={item} onEdit={onEdit} onDuplicate={onDuplicate} onCancel={onCancel} /></td></tr>;
}

function MovementCard({ item, onEdit, onDuplicate, onCancel }: { item: MovementItem; onEdit: (item: MovementItem) => void; onDuplicate: (item: MovementItem) => void; onCancel: (item: MovementItem) => void }) {
  return <article className={cn("p-4", item.status === "cancelled" && "bg-muted/20 text-muted-foreground")}><div className="flex items-start justify-between gap-3"><div><p className="font-medium text-foreground">{item.description}</p><p className="mt-1 text-xs">{formatDate(item.occurredAt)} · {item.accountName}</p></div><StatusBadge item={item} /></div><div className="mt-3 flex items-end justify-between gap-3"><p className="text-sm">{item.categoryName}{item.subcategoryName ? ` · ${item.subcategoryName}` : ""}</p><p className={cn("font-semibold tabular-nums", item.type === "income" ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400")}>{item.type === "income" ? "+" : "−"}{formatMoney(item.amount, item.currency)}</p></div><div className="mt-3 border-t border-border pt-3"><Actions item={item} onEdit={onEdit} onDuplicate={onDuplicate} onCancel={onCancel} /></div></article>;
}

function StatusBadge({ item }: { item: MovementItem }) {
  return item.status === "active" ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400"><span aria-hidden="true">●</span>Activo</span> : <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-1 text-xs font-medium text-muted-foreground"><CircleX className="size-3" aria-hidden="true" />Cancelado</span>;
}

function Actions({ item, onEdit, onDuplicate, onCancel }: { item: MovementItem; onEdit: (item: MovementItem) => void; onDuplicate: (item: MovementItem) => void; onCancel: (item: MovementItem) => void }) {
  return <div className="flex flex-wrap justify-end gap-1"><Button variant="ghost" size="sm" onClick={() => onDuplicate(item)}><Copy aria-hidden="true" />Duplicar</Button>{item.status === "active" && <><Button variant="ghost" size="sm" onClick={() => onEdit(item)}><Pencil aria-hidden="true" />Editar</Button><Button variant="destructive" size="sm" onClick={() => onCancel(item)}><CircleX aria-hidden="true" />Cancelar</Button></>}</div>;
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return <section className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-muted/20 px-5 py-14 text-center"><ReceiptText className="size-8 text-muted-foreground" aria-hidden="true" /><h2 className="mt-4 font-semibold">No hay movimientos para estos filtros</h2><p className="mt-1 max-w-md text-sm text-muted-foreground">Registra el primero para comenzar a ver ingresos, gastos y el neto de este periodo.</p><Button className="mt-5" onClick={onCreate}><FilePlus2 aria-hidden="true" />Nuevo movimiento</Button></section>;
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

function formatDate(value: string): string { return new Intl.DateTimeFormat("es-MX", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value)); }
