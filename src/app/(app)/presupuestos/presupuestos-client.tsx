"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, Pencil, Plus, Target, Trash2, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";

import { AppShellView } from "@/components/app-shell/app-shell-view";
import { Button } from "@/components/ui/button";
import { Popup } from "@/components/ui/popup";
import { Field, Select, TextInput } from "@/app/wizard/components/field";
import { formatMoney } from "@/lib/finance/client/format";
import type { Budget, BudgetLimit } from "@/lib/finance/domain/budget";
import { cn } from "@/lib/utils";

type BudgetableCategory = { id: string; name: string };

type PreviousMonth = {
  month: string;
  currency: string;
  limits: BudgetLimit[];
};

type Props = {
  month: string;
  budget: Budget | null;
  categories: BudgetableCategory[];
  previous: PreviousMonth | null;
};

type Notice = { variant: "success" | "error"; title: string; message: string };

type ApiResponse =
  | { ok: true; budget: Budget | null }
  | { ok: false; error?: { message?: string; fields?: { field: string; message: string }[] } };

/**
 * `2026-07` → `julio de 2026`.
 *
 * `timeZone: "UTC"` no es opcional: el mes se ancla al primer instante en UTC, y
 * formatear en la zona local devuelve el mes anterior para cualquier offset negativo
 * (en UTC-6, el 1 de julio 00:00 UTC es el 30 de junio).
 */
export function monthLabel(month: string): string {
  const [year, index] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("es-MX", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, index - 1, 1)));
}

export function shiftMonth(month: string, delta: number): string {
  const [year, index] = month.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, index - 1 + delta, 1));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}`;
}

/**
 * Porcentaje consumido de un tope. Se acota a 999 para que un desvío enorme no
 * desmaquete la fila; el monto real sigue visible al lado.
 */
export function consumedPercent(limit: BudgetLimit): number {
  if (limit.amount <= 0) return 0;
  return Math.min(999, Math.round((limit.spent / limit.amount) * 100));
}

export function PresupuestosClient({ month, budget: initialBudget, categories, previous }: Props) {
  const router = useRouter();
  const [budget, setBudget] = useState(initialBudget);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<BudgetLimit | null>(null);
  const [copyOpen, setCopyOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const limits = budget?.limits ?? [];
  const currency = budget?.currency ?? previous?.currency ?? "MXN";
  const assigned = limits.reduce((total, limit) => total + limit.amount, 0);
  const spent = limits.reduce((total, limit) => total + limit.spent, 0);

  function goToMonth(next: string): void {
    router.push(`/presupuestos?periodo=${next}`, { scroll: false });
  }

  function openCreate(): void {
    setEditing(null);
    setEditorOpen(true);
  }

  function openEdit(limit: BudgetLimit): void {
    setEditing(limit);
    setEditorOpen(true);
  }

  async function submitLimit(categoryId: string, amount: number): Promise<void> {
    setPending(true);
    try {
      const res = await fetch(`/api/presupuestos?periodo=${month}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId, amount }),
      });
      const json = (await res.json()) as ApiResponse;
      if (!res.ok || !json.ok) {
        setNotice({
          variant: "error",
          title: "No pudimos guardar el tope",
          message: (!json.ok && json.error?.message) || "Intenta de nuevo.",
        });
        return;
      }
      setBudget(json.budget);
      setEditorOpen(false);
      setEditing(null);
      router.refresh();
      setNotice({
        variant: "success",
        title: editing ? "Tope actualizado" : "Tope agregado",
        message: "Ya se refleja en el presupuesto del mes.",
      });
    } catch {
      setNotice({
        variant: "error",
        title: "No pudimos guardar el tope",
        message: "Revisa tu conexion e intenta de nuevo.",
      });
    } finally {
      setPending(false);
    }
  }

  async function removeLimit(limit: BudgetLimit): Promise<void> {
    setPending(true);
    try {
      const res = await fetch(
        `/api/presupuestos/topes/${limit.categoryId}?periodo=${month}`,
        { method: "DELETE" },
      );
      const json = (await res.json()) as ApiResponse;
      if (!res.ok || !json.ok) {
        setNotice({
          variant: "error",
          title: "No pudimos eliminar el tope",
          message: (!json.ok && json.error?.message) || "Intenta de nuevo.",
        });
        return;
      }
      setBudget(json.budget);
      router.refresh();
      setNotice({
        variant: "success",
        title: "Tope eliminado",
        message: `${limit.categoryName} ya no tiene tope este mes.`,
      });
    } catch {
      setNotice({
        variant: "error",
        title: "No pudimos eliminar el tope",
        message: "Revisa tu conexion e intenta de nuevo.",
      });
    } finally {
      setPending(false);
    }
  }

  async function copyPrevious(categoryIds: string[]): Promise<void> {
    setPending(true);
    try {
      const res = await fetch(`/api/presupuestos/copiar?periodo=${month}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryIds }),
      });
      const json = (await res.json()) as ApiResponse;
      if (!res.ok || !json.ok) {
        setNotice({
          variant: "error",
          title: "No pudimos copiar el presupuesto",
          message: (!json.ok && json.error?.message) || "Intenta de nuevo.",
        });
        return;
      }
      setBudget(json.budget);
      setCopyOpen(false);
      router.refresh();
      setNotice({
        variant: "success",
        title: "Presupuesto copiado",
        message: "Ajusta los topes que necesites cambiar.",
      });
    } catch {
      setNotice({
        variant: "error",
        title: "No pudimos copiar el presupuesto",
        message: "Revisa tu conexion e intenta de nuevo.",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <AppShellView
        title="Presupuestos"
        description="Define cuanto quieres gastar por categoria y revisa como vas en el mes."
      >
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* El selector ocupa el ancho disponible: es la navegación principal de la vista. */}
            <nav
              aria-label="Periodo del presupuesto"
              className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-2xl border border-border bg-card px-3 py-2 shadow-sm"
            >
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Ir a ${monthLabel(shiftMonth(month, -1))}`}
                onClick={() => goToMonth(shiftMonth(month, -1))}
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Anterior</span>
              </Button>

              {/* `first-letter:uppercase` y no `capitalize`: este último pondría mayúscula
                  en cada palabra y produciría "Julio De 2026". */}
              <p className="truncate text-base font-semibold text-foreground first-letter:uppercase">
                {monthLabel(month)}
              </p>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Ir a ${monthLabel(shiftMonth(month, 1))}`}
                onClick={() => goToMonth(shiftMonth(month, 1))}
              >
                <span className="hidden sm:inline">Siguiente</span>
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
            </nav>

            {limits.length > 0 ? (
              <Button
                type="button"
                className="shrink-0"
                onClick={openCreate}
                disabled={categories.length === 0}
              >
                <Plus className="size-4" aria-hidden="true" />
                Nuevo tope
              </Button>
            ) : null}
          </div>

          <p aria-live="polite" className="sr-only">
            {limits.length === 0
              ? `Sin presupuesto para ${monthLabel(month)}.`
              : `${limits.length} topes en ${monthLabel(month)}.`}
          </p>

          {budget && budget.spendingInOtherCurrencies.length > 0 ? (
            <OtherCurrenciesNotice
              currency={budget.currency}
              spending={budget.spendingInOtherCurrencies}
            />
          ) : null}

          <section className="rounded-2xl border border-border bg-card shadow-sm">
            <h2 className="sr-only">Topes del mes</h2>
            {limits.length === 0 ? (
              <EmptyMonth
                month={month}
                previous={previous}
                canCreate={categories.length > 0}
                onCreate={openCreate}
                onCopy={() => setCopyOpen(true)}
              />
            ) : (
              <>
                <ul className="divide-y divide-border">
                  {limits.map((limit) => (
                    <LimitRow
                      key={limit.categoryId}
                      limit={limit}
                      currency={currency}
                      disabled={pending}
                      onEdit={() => openEdit(limit)}
                      onRemove={() => void removeLimit(limit)}
                    />
                  ))}
                </ul>
                <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-4 text-sm">
                  <span className="text-muted-foreground">
                    {limits.length} tope{limits.length === 1 ? "" : "s"}
                  </span>
                  <span className="font-medium tabular-nums text-foreground">
                    {formatMoney(spent, currency)} de {formatMoney(assigned, currency)}
                  </span>
                </footer>
              </>
            )}
          </section>
        </section>
      </AppShellView>

      {notice ? (
        <Popup
          variant={notice.variant}
          title={notice.title}
          onClose={() => setNotice(null)}
          autoClose={notice.variant === "success" ? 3000 : undefined}
        >
          {notice.message}
        </Popup>
      ) : null}

      {editorOpen ? (
        <LimitDialog
          limit={editing}
          categories={categories}
          currency={currency}
          pending={pending}
          onClose={() => {
            setEditorOpen(false);
            setEditing(null);
          }}
          onSubmit={submitLimit}
        />
      ) : null}

      {copyOpen && previous ? (
        <CopyDialog
          previous={previous}
          pending={pending}
          onClose={() => setCopyOpen(false)}
          onConfirm={copyPrevious}
        />
      ) : null}
    </>
  );
}

function LimitRow({
  limit,
  currency,
  disabled,
  onEdit,
  onRemove,
}: {
  limit: BudgetLimit;
  currency: string;
  disabled: boolean;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const percent = consumedPercent(limit);
  const exceeded = limit.spent > limit.amount;

  return (
    <li className="flex flex-col gap-3 px-5 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-medium text-foreground">{limit.categoryName}</h3>
            {/* El exceso no se comunica solo con color: lleva icono y texto. */}
            {exceeded ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                <TriangleAlert className="size-3" aria-hidden="true" />
                Excedido
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm tabular-nums text-muted-foreground">
            {formatMoney(limit.spent, currency)} de {formatMoney(limit.amount, currency)}
            <span className="ml-2">· {percent}%</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={onEdit}>
            <Pencil className="size-4" aria-hidden="true" />
            Editar
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            aria-label={`Eliminar el tope de ${limit.categoryName}`}
            onClick={onRemove}
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Consumo de ${limit.categoryName}`}
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width]",
            exceeded ? "bg-destructive" : "bg-primary",
          )}
          style={{ width: `${Math.min(100, percent)}%` }}
        />
      </div>
    </li>
  );
}

function OtherCurrenciesNotice({
  currency,
  spending,
}: {
  currency: string;
  spending: { currency: string; total: number }[];
}) {
  const detail = spending
    .map((item) => formatMoney(item.total, item.currency))
    .join(", ");

  return (
    <section
      role="status"
      className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-5 py-4 text-sm"
    >
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden="true" />
      <p className="text-foreground">
        Este mes tambien registraste gasto en otras monedas ({detail}). No se suma al
        consumo porque el presupuesto esta en {currency} y no convertimos tipos de cambio.
      </p>
    </section>
  );
}

function EmptyMonth({
  month,
  previous,
  canCreate,
  onCreate,
  onCopy,
}: {
  month: string;
  previous: PreviousMonth | null;
  canCreate: boolean;
  onCreate: () => void;
  onCopy: () => void;
}) {
  return (
    <div className="flex flex-col items-center px-5 py-12 text-center">
      <Target className="size-8 text-muted-foreground" aria-hidden="true" />
      <p className="mt-4 font-medium text-foreground">
        Sin presupuesto para <span className="first-letter:uppercase">{monthLabel(month)}</span>
      </p>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        {previous
          ? `Puedes copiar los topes de ${monthLabel(previous.month)} y ajustarlos, o empezar de cero.`
          : "Asigna un tope a cada categoria de gasto que quieras vigilar este mes."}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {previous ? (
          <Button type="button" onClick={onCopy}>
            Copiar de {monthLabel(previous.month)}
          </Button>
        ) : null}
        <Button
          type="button"
          variant={previous ? "outline" : "default"}
          disabled={!canCreate}
          onClick={onCreate}
        >
          <Plus className="size-4" aria-hidden="true" />
          Agregar tope
        </Button>
      </div>
      {!canCreate ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Todas tus categorias de gasto ya tienen tope este mes.
        </p>
      ) : null}
    </div>
  );
}

function LimitDialog({
  limit,
  categories,
  currency,
  pending,
  onClose,
  onSubmit,
}: {
  limit: BudgetLimit | null;
  categories: BudgetableCategory[];
  currency: string;
  pending: boolean;
  onClose: () => void;
  onSubmit: (categoryId: string, amount: number) => Promise<void>;
}) {
  const [categoryId, setCategoryId] = useState(limit?.categoryId ?? categories[0]?.id ?? "");
  const [amount, setAmount] = useState(limit ? String(limit.amount) : "");
  const [error, setError] = useState<string | null>(null);

  function submit(): void {
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError("El monto debe ser mayor a cero.");
      return;
    }
    if (!categoryId) {
      setError("Selecciona una categoria.");
      return;
    }
    setError(null);
    void onSubmit(categoryId, value);
  }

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
        aria-labelledby="budget-limit-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-background shadow-xl"
      >
        <header className="border-b border-border px-5 py-4">
          <h2 id="budget-limit-title" className="text-lg font-semibold text-foreground">
            {limit ? `Tope de ${limit.categoryName}` : "Nuevo tope"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Cuanto quieres gastar como maximo en esta categoria durante el mes.
          </p>
        </header>

        <div className="space-y-5 px-5 py-5">
          {limit ? null : (
            <Field label="Categoria" htmlFor="budget-category" required>
              <Select
                id="budget-category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <Field label="Monto" htmlFor="budget-amount" required error={error ?? undefined}>
            <TextInput
              id="budget-amount"
              type="number"
              min="0.01"
              step="0.01"
              inputMode="decimal"
              autoFocus
              suffix={currency}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              invalid={Boolean(error)}
            />
          </Field>
        </div>

        <footer className="flex justify-end gap-2 border-t border-border px-5 py-4">
          <Button type="button" variant="ghost" disabled={pending} onClick={onClose}>
            Cancelar
          </Button>
          <Button type="button" disabled={pending} onClick={submit}>
            {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            Guardar tope
          </Button>
        </footer>
      </div>
    </div>
  );
}

function CopyDialog({
  previous,
  pending,
  onClose,
  onConfirm,
}: {
  previous: PreviousMonth;
  pending: boolean;
  onClose: () => void;
  onConfirm: (categoryIds: string[]) => Promise<void>;
}) {
  // Se pueden descartar lineas antes de confirmar: arrastrar categorias que ya no se
  // usan seria exactamente el dato basura que nadie limpia despues.
  const [selected, setSelected] = useState<string[]>(
    previous.limits.map((limit) => limit.categoryId),
  );

  function toggle(categoryId: string): void {
    setSelected((current) =>
      current.includes(categoryId)
        ? current.filter((id) => id !== categoryId)
        : [...current, categoryId],
    );
  }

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
        aria-labelledby="budget-copy-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-background shadow-xl"
      >
        <header className="border-b border-border px-5 py-4">
          <h2 id="budget-copy-title" className="text-lg font-semibold text-foreground">
            Copiar de <span className="first-letter:uppercase">{monthLabel(previous.month)}</span>
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Desmarca los topes que ya no quieras arrastrar.
          </p>
        </header>

        <ul className="divide-y divide-border">
          {previous.limits.map((limit) => (
            <li key={limit.categoryId} className="px-5 py-3">
              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  className="size-4 rounded border-input"
                  checked={selected.includes(limit.categoryId)}
                  onChange={() => toggle(limit.categoryId)}
                />
                <span className="flex-1 text-foreground">{limit.categoryName}</span>
                <span className="tabular-nums text-muted-foreground">
                  {formatMoney(limit.amount, previous.currency)}
                </span>
              </label>
            </li>
          ))}
        </ul>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-4">
          <span className="text-sm text-muted-foreground">
            {selected.length} de {previous.limits.length} seleccionados
          </span>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" disabled={pending} onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={pending || selected.length === 0}
              onClick={() => void onConfirm(selected)}
            >
              {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
              Copiar topes
            </Button>
          </div>
        </footer>
      </div>
    </div>
  );
}
