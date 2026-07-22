"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Pencil, Plus, Power, RotateCcw, SlidersHorizontal, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";

import { AppShellView } from "@/components/app-shell/app-shell-view";
import { Button } from "@/components/ui/button";
import { Popup } from "@/components/ui/popup";
import { Field, FieldGroup, Select, TextInput } from "@/app/wizard/components/field";
import { COUNTRY_OPTIONS } from "@/lib/finance/domain/countries";
import { formatMoney } from "@/lib/finance/client/format";
import {
  accountFiltersToParams,
  countActiveAccountFilters,
  DEFAULT_ACCOUNT_FILTERS,
  filterAccounts,
  type AccountFilters,
} from "@/lib/finance/client/account-filters";
import { ACCOUNT_TYPE_LABELS, type AccountType } from "@/app/wizard/wizard-constants";

type AccountStatus = "active" | "inactive";

export type AccountViewModel = {
  id: string;
  type: AccountType;
  status: AccountStatus;
  name: string;
  institution: string;
  currency: string;
  alias: string | null;
  lastFourDigits: string | null;
  notes: string | null;
  currentBalance: number | null;
  initialBalance: number | null;
  statementBalance: number | null;
  creditLimit: number | null;
  statementClosingDay: number | null;
  paymentDueDay: number | null;
  minimumPayment: number | null;
  paymentToAvoidInterest: number | null;
  interestRate: number | null;
  annualFee: number | null;
  inactiveAt: string | null;
};

type AccountFormState = Omit<AccountViewModel, "id" | "status" | "inactiveAt">;

type AccountPayload = {
  type: AccountType;
  name: string;
  institution: string;
  currency: string;
  alias: string | null;
  lastFourDigits: string | null;
  notes: string | null;
  currentBalance: number | null;
  initialBalance: number | null;
  statementBalance: number | null;
  creditLimit: number | null;
  statementClosingDay: number | null;
  paymentDueDay: number | null;
  minimumPayment: number | null;
  paymentToAvoidInterest: number | null;
  interestRate: number | null;
  annualFee: number | null;
};

type Props = {
  accounts: AccountViewModel[];
  initialOpenCreate: boolean;
  initialFilters: AccountFilters;
};

type ApiSuccess = { ok: true; account: AccountViewModel };
type ApiFailure = {
  ok: false;
  error?: { message?: string; fields?: Array<{ field: string; message: string }> };
};

const EMPTY_FORM: AccountFormState = {
  type: "debit",
  name: "",
  institution: "",
  currency: "USD",
  alias: null,
  lastFourDigits: null,
  notes: null,
  currentBalance: null,
  initialBalance: null,
  statementBalance: null,
  creditLimit: null,
  statementClosingDay: null,
  paymentDueDay: null,
  minimumPayment: null,
  paymentToAvoidInterest: null,
  interestRate: null,
  annualFee: null,
};

function sortAccounts(items: AccountViewModel[]) {
  return [...items].sort((a, b) => {
    if (a.status !== b.status) return a.status.localeCompare(b.status);
    const name = a.name.localeCompare(b.name);
    return name !== 0 ? name : a.institution.localeCompare(b.institution);
  });
}

function toForm(account?: AccountViewModel | null): AccountFormState {
  if (!account) return EMPTY_FORM;
  return {
    type: account.type,
    name: account.name,
    institution: account.institution,
    currency: account.currency,
    alias: account.alias,
    lastFourDigits: account.lastFourDigits,
    notes: account.notes,
    currentBalance: account.currentBalance,
    initialBalance: account.initialBalance,
    statementBalance: account.statementBalance,
    creditLimit: account.creditLimit,
    statementClosingDay: account.statementClosingDay,
    paymentDueDay: account.paymentDueDay,
    minimumPayment: account.minimumPayment,
    paymentToAvoidInterest: account.paymentToAvoidInterest,
    interestRate: account.interestRate,
    annualFee: account.annualFee,
  };
}

function toPayload(form: AccountFormState): AccountPayload {
  const isCredit = form.type === "credit";
  return {
    type: form.type,
    name: form.name,
    institution: form.institution,
    currency: form.currency,
    alias: form.alias || null,
    lastFourDigits: form.lastFourDigits || null,
    notes: form.notes || null,
    currentBalance: form.currentBalance,
    initialBalance: form.initialBalance,
    statementBalance: isCredit ? form.statementBalance : null,
    creditLimit: isCredit ? form.creditLimit : null,
    statementClosingDay: isCredit ? form.statementClosingDay : null,
    paymentDueDay: isCredit ? form.paymentDueDay : null,
    minimumPayment: isCredit ? form.minimumPayment : null,
    paymentToAvoidInterest: isCredit ? form.paymentToAvoidInterest : null,
    interestRate: isCredit ? form.interestRate : null,
    annualFee: isCredit ? form.annualFee : null,
  };
}

function fieldError(
  fields: Array<{ field: string; message: string }>,
  field: string,
) {
  const exact = fields.find((item) => item.field === field);
  if (exact) return exact.message;
  const root = fields.find((item) => item.field === "root");
  return root?.message;
}

function moneyLabel(amount: number | null, currency: string) {
  return amount === null ? null : formatMoney(amount, currency);
}

function balanceLabel(account: AccountViewModel): string {
  if (account.type === "credit") {
    if (account.statementBalance !== null) {
      return `Saldo al corte ${formatMoney(account.statementBalance, account.currency)}`;
    }
    if (account.creditLimit !== null) {
      return `Limite ${formatMoney(account.creditLimit, account.currency)}`;
    }
  }
  if (account.currentBalance !== null) {
    return `Saldo actual ${formatMoney(account.currentBalance, account.currency)}`;
  }
  return "Sin saldo registrado";
}

export function CuentasClient({ accounts: initialAccounts, initialOpenCreate, initialFilters }: Props) {
  const router = useRouter();
  const [accounts, setAccounts] = useState(() => sortAccounts(initialAccounts));
  const [filters, setFilters] = useState<AccountFilters>(initialFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(initialOpenCreate);
  const [editing, setEditing] = useState<AccountViewModel | null>(null);
  const [form, setForm] = useState<AccountFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<Array<{ field: string; message: string }>>([]);
  const [statusTarget, setStatusTarget] = useState<AccountViewModel | null>(null);
  const [statusAction, setStatusAction] = useState<"inactivate" | "reactivate">("inactivate");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ variant: "success" | "error"; title: string; message: string } | null>(null);

  // Al cerrar el editor abierto por `?nueva=1` se limpia ese parámetro, pero se conservan
  // los filtros: quitarlos aquí descartaría la búsqueda que el usuario tenía puesta.
  useEffect(() => {
    if (!editorOpen && initialOpenCreate) {
      const query = accountFiltersToParams(filters).toString();
      router.replace(query ? `/cuentas?${query}` : "/cuentas", { scroll: false });
    }
  }, [editorOpen, initialOpenCreate, filters, router]);

  const visibleAccounts = useMemo(() => filterAccounts(accounts, filters), [accounts, filters]);
  const activeFilters = countActiveAccountFilters(filters);

  // Solo las monedas que el usuario tiene: ofrecer el catálogo ISO completo garantiza
  // estados vacíos para cualquier moneda que no use.
  const availableCurrencies = useMemo(
    () => [...new Set(accounts.map((account) => account.currency))].sort(),
    [accounts],
  );

  /** Los filtros viven en la URL para que recargar o compartirla reproduzca la vista. */
  function updateFilters(next: AccountFilters): void {
    setFilters(next);
    const params = accountFiltersToParams(next);
    const query = params.toString();
    router.replace(query ? `/cuentas?${query}` : "/cuentas", { scroll: false });
  }

  function setFilter<K extends keyof AccountFilters>(key: K, value: AccountFilters[K]): void {
    updateFilters({ ...filters, [key]: value });
  }

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFieldErrors([]);
    setEditorOpen(true);
  }

  function openEdit(account: AccountViewModel) {
    setEditing(account);
    setForm(toForm(account));
    setFieldErrors([]);
    setEditorOpen(true);
  }

  function closeEditor() {
    setEditorOpen(false);
    setEditing(null);
    setFieldErrors([]);
    setForm(EMPTY_FORM);
  }

  function setNumber<K extends keyof AccountFormState>(key: K, value: string) {
    setForm((prev) => ({
      ...prev,
      [key]: value === "" ? null : Number(value),
    }));
  }

  async function submitAccount() {
    setPending(true);
    setFieldErrors([]);
    setNotice(null);
    const method = editing ? "PATCH" : "POST";
    const url = editing ? `/api/cuentas/${editing.id}` : "/api/cuentas";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toPayload(form)),
      });
      const json = (await res.json()) as ApiSuccess | ApiFailure;
      if (!res.ok || !json.ok) {
        setFieldErrors(json.ok ? [] : json.error?.fields ?? []);
        setNotice({
          variant: "error",
          title: "No pudimos guardar la cuenta",
          message: json.ok ? "Intenta de nuevo." : json.error?.message ?? "Intenta de nuevo.",
        });
        return;
      }
      setAccounts((prev) =>
        sortAccounts(
          editing
            ? prev.map((account) => (account.id === json.account.id ? json.account : account))
            : [json.account, ...prev],
        ),
      );
      closeEditor();
      setNotice({
        variant: "success",
        title: editing ? "Cuenta actualizada" : "Cuenta creada",
        message: editing
          ? "Los cambios ya se reflejan en tu lista."
          : "Ya puedes usarla en el resto del flujo.",
      });
    } catch {
      setNotice({
        variant: "error",
        title: "No pudimos guardar la cuenta",
        message: "Revisa tu conexion e intenta de nuevo.",
      });
    } finally {
      setPending(false);
    }
  }

  async function confirmStatusChange() {
    if (!statusTarget) return;
    setPending(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/cuentas/${statusTarget.id}/${statusAction}`, {
        method: "POST",
      });
      const json = (await res.json()) as ApiSuccess | ApiFailure;
      if (!res.ok || !json.ok) {
        setNotice({
          variant: "error",
          title: "No pudimos actualizar la cuenta",
          message: json.ok ? "Intenta de nuevo." : json.error?.message ?? "Intenta de nuevo.",
        });
        return;
      }
      setAccounts((prev) =>
        sortAccounts(
          prev.map((account) =>
            account.id === json.account.id ? json.account : account,
          ),
        ),
      );
      setStatusTarget(null);
      setNotice({
        variant: "success",
        title:
          statusAction === "inactivate"
            ? "Cuenta inactivada"
            : "Cuenta reactivada",
        message:
          statusAction === "inactivate"
            ? "La cuenta se ocultara del listado por defecto."
            : "La cuenta vuelve a estar disponible.",
      });
    } catch {
      setNotice({
        variant: "error",
        title: "No pudimos actualizar la cuenta",
        message: "Revisa tu conexion e intenta de nuevo.",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <AppShellView
        title="Cuentas"
        description="Crea, edita y administra las cuentas financieras del usuario sin volver al onboarding."
        cta={{ label: "Nueva cuenta", href: "/cuentas?nueva=1" }}
      >
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                aria-expanded={filtersOpen}
                aria-controls="account-filters"
                onClick={() => setFiltersOpen((current) => !current)}
              >
                <SlidersHorizontal className="size-4" aria-hidden="true" />
                Filtros
                {activeFilters > 0 ? (
                  <span className="ml-1 inline-flex size-5 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {activeFilters}
                    <span className="sr-only"> filtros activos</span>
                  </span>
                ) : null}
              </Button>
              {activeFilters > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => updateFilters(DEFAULT_ACCOUNT_FILTERS)}
                >
                  Limpiar filtros
                </Button>
              ) : null}
            </div>
            <Button type="button" onClick={openCreate}>
              <Plus className="size-4" aria-hidden="true" />
              Nueva cuenta
            </Button>
          </div>

          {filtersOpen ? (
            <section
              id="account-filters"
              aria-label="Filtros de cuentas"
              className="grid gap-4 rounded-2xl border border-border bg-card px-5 py-5 shadow-sm sm:grid-cols-2 xl:grid-cols-4"
            >
              <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-muted-foreground sm:col-span-2 xl:col-span-1">
                Buscar
                <TextInput
                  value={filters.q}
                  placeholder="Nombre, banco, alias o ****1234"
                  onChange={(event) => setFilter("q", event.target.value)}
                />
              </label>
              <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                Tipo
                <Select value={filters.type} onChange={(event) => setFilter("type", event.target.value)}>
                  <option value="">Todos los tipos</option>
                  {(Object.keys(ACCOUNT_TYPE_LABELS) as AccountType[]).map((type) => (
                    <option key={type} value={type}>
                      {ACCOUNT_TYPE_LABELS[type]}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                Moneda
                <Select
                  value={filters.currency}
                  onChange={(event) => setFilter("currency", event.target.value)}
                >
                  <option value="">Todas las monedas</option>
                  {availableCurrencies.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-muted-foreground">
                Estado
                <Select
                  value={filters.status}
                  onChange={(event) =>
                    setFilter("status", event.target.value as AccountFilters["status"])
                  }
                >
                  <option value="active">Activas</option>
                  <option value="inactive">Inactivas</option>
                  <option value="all">Todas</option>
                </Select>
              </label>
            </section>
          ) : null}

          <div className="space-y-4">
            <section className="rounded-2xl border border-border bg-card shadow-sm">
              <h2 className="sr-only">Listado de cuentas</h2>
              {visibleAccounts.length === 0 ? (
                <div className="flex flex-col items-center px-5 py-12 text-center">
                  <Wallet className="size-8 text-muted-foreground" aria-hidden="true" />
                  <p className="mt-4 font-medium text-foreground">
                    {accounts.length === 0
                      ? "Todavia no has cargado cuentas"
                      : "No hay cuentas para este filtro"}
                  </p>
                  <p className="mt-1 max-w-md text-sm text-muted-foreground">
                    {accounts.length === 0
                      ? "Si omitiste este paso en el wizard, puedes crear tu primera cuenta desde aqui."
                      : "Ajusta o limpia los filtros para ver mas cuentas."}
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    <Button type="button" onClick={openCreate}>
                      Agregar cuenta
                    </Button>
                    {accounts.length > 0 ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => updateFilters(DEFAULT_ACCOUNT_FILTERS)}
                      >
                        Limpiar filtros
                      </Button>
                    ) : null}
                  </div>
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {visibleAccounts.map((account) => (
                    <li
                      key={account.id}
                      className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-medium text-foreground">{account.name}</h3>
                          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                            {ACCOUNT_TYPE_LABELS[account.type]}
                          </span>
                          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                            {account.currency}
                          </span>
                          <span
                            className={
                              account.status === "active"
                                ? "rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
                                : "rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300"
                            }
                          >
                            {account.status === "active" ? "Activa" : "Inactiva"}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {account.institution}
                          {account.alias ? ` · ${account.alias}` : ""}
                          {account.lastFourDigits ? ` · ****${account.lastFourDigits}` : ""}
                        </p>
                        {account.notes ? (
                          <p className="mt-2 text-sm text-muted-foreground">{account.notes}</p>
                        ) : null}
                      </div>

                      <div className="flex flex-col gap-3 sm:items-end">
                        <div className="sm:text-right">
                          <p className="text-sm font-semibold text-foreground">
                            {balanceLabel(account)}
                          </p>
                          {account.status === "inactive" && account.inactiveAt ? (
                            <p className="mt-1 text-xs text-muted-foreground">
                              Inactiva desde {new Date(account.inactiveAt).toLocaleDateString("es-MX")}
                            </p>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button type="button" variant="outline" size="sm" onClick={() => openEdit(account)}>
                            <Pencil className="size-4" aria-hidden="true" />
                            Editar
                          </Button>
                          {account.status === "active" ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setStatusAction("inactivate");
                                setStatusTarget(account);
                              }}
                            >
                              <Power className="size-4" aria-hidden="true" />
                              Inactivar
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setStatusAction("reactivate");
                                setStatusTarget(account);
                              }}
                            >
                              <RotateCcw className="size-4" aria-hidden="true" />
                              Reactivar
                            </Button>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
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
        <div className="fixed inset-0 z-40 flex items-end bg-black/40 p-4 sm:items-center sm:justify-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-editor-title"
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-border bg-background shadow-xl"
          >
            <div className="border-b border-border px-5 py-4">
              <h2 id="account-editor-title" className="text-lg font-semibold text-foreground">
                {editing ? "Editar cuenta" : "Nueva cuenta"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Captura los datos que el usuario necesita para identificar y operar esta cuenta.
              </p>
            </div>

            <div className="space-y-5 px-5 py-5">
              <FieldGroup>
                <Field label="Tipo" required error={fieldError(fieldErrors, "root.type")}>
                  <Select
                    value={form.type}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        type: event.target.value as AccountType,
                      }))
                    }
                  >
                    {(Object.keys(ACCOUNT_TYPE_LABELS) as AccountType[]).map((type) => (
                      <option key={type} value={type}>
                        {ACCOUNT_TYPE_LABELS[type]}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Moneda" required error={fieldError(fieldErrors, "root.currency")}>
                  <Select
                    value={form.currency}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        currency: event.target.value.toUpperCase(),
                      }))
                    }
                  >
                    {COUNTRY_OPTIONS.map((country) => (
                      <option key={country.currency} value={country.currency}>
                        {country.currency} - {country.currencyName}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Nombre" required error={fieldError(fieldErrors, "root.name")}>
                  <TextInput
                    value={form.name}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, name: event.target.value }))
                    }
                    placeholder="Ej. Nomina"
                  />
                </Field>

                <Field
                  label="Institucion"
                  required
                  error={fieldError(fieldErrors, "root.institution")}
                >
                  <TextInput
                    value={form.institution}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, institution: event.target.value }))
                    }
                    placeholder="Ej. BBVA"
                  />
                </Field>

                <Field label="Alias" optional error={fieldError(fieldErrors, "root.alias")}>
                  <TextInput
                    value={form.alias ?? ""}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, alias: event.target.value || null }))
                    }
                    placeholder="Mi tarjeta principal"
                  />
                </Field>

                <Field
                  label="Ultimos 4 digitos"
                  optional
                  error={fieldError(fieldErrors, "root.lastFourDigits")}
                >
                  <TextInput
                    inputMode="numeric"
                    pattern="\\d{4}"
                    maxLength={4}
                    value={form.lastFourDigits ?? ""}
                    onChange={(event) =>
                      setForm((prev) => ({
                        ...prev,
                        lastFourDigits: event.target.value.replace(/\D/g, "").slice(0, 4) || null,
                      }))
                    }
                  />
                </Field>

                <Field
                  label="Saldo inicial"
                  optional
                  hint={moneyLabel(form.initialBalance, form.currency) ?? undefined}
                  error={fieldError(fieldErrors, "root.initialBalance")}
                >
                  <TextInput
                    type="number"
                    inputMode="decimal"
                    value={form.initialBalance ?? ""}
                    onChange={(event) => setNumber("initialBalance", event.target.value)}
                    prefix={form.currency}
                  />
                </Field>

                <Field
                  label="Saldo actual"
                  optional
                  hint={moneyLabel(form.currentBalance, form.currency) ?? undefined}
                  error={fieldError(fieldErrors, "root.currentBalance")}
                >
                  <TextInput
                    type="number"
                    inputMode="decimal"
                    value={form.currentBalance ?? ""}
                    onChange={(event) => setNumber("currentBalance", event.target.value)}
                    prefix={form.currency}
                  />
                </Field>
              </FieldGroup>

              {form.type === "credit" ? (
                <FieldGroup>
                  <Field
                    label="Limite de credito"
                    required
                    error={fieldError(fieldErrors, "root.creditLimit")}
                  >
                    <TextInput
                      type="number"
                      inputMode="decimal"
                      value={form.creditLimit ?? ""}
                      onChange={(event) => setNumber("creditLimit", event.target.value)}
                      prefix={form.currency}
                    />
                  </Field>

                  <Field
                    label="Saldo al corte"
                    optional
                    hint={moneyLabel(form.statementBalance, form.currency) ?? undefined}
                    error={fieldError(fieldErrors, "root.statementBalance")}
                  >
                    <TextInput
                      type="number"
                      inputMode="decimal"
                      value={form.statementBalance ?? ""}
                      onChange={(event) => setNumber("statementBalance", event.target.value)}
                      prefix={form.currency}
                    />
                  </Field>

                  <Field
                    label="Dia de corte"
                    required
                    error={fieldError(fieldErrors, "root.statementClosingDay")}
                  >
                    <TextInput
                      type="number"
                      min={1}
                      max={31}
                      value={form.statementClosingDay ?? ""}
                      onChange={(event) => setNumber("statementClosingDay", event.target.value)}
                    />
                  </Field>

                  <Field
                    label="Dia limite de pago"
                    required
                    error={fieldError(fieldErrors, "root.paymentDueDay")}
                  >
                    <TextInput
                      type="number"
                      min={1}
                      max={31}
                      value={form.paymentDueDay ?? ""}
                      onChange={(event) => setNumber("paymentDueDay", event.target.value)}
                    />
                  </Field>

                  <Field
                    label="Pago minimo"
                    optional
                    error={fieldError(fieldErrors, "root.minimumPayment")}
                  >
                    <TextInput
                      type="number"
                      inputMode="decimal"
                      value={form.minimumPayment ?? ""}
                      onChange={(event) => setNumber("minimumPayment", event.target.value)}
                      prefix={form.currency}
                    />
                  </Field>

                  <Field
                    label="Pago para no generar intereses"
                    optional
                    error={fieldError(fieldErrors, "root.paymentToAvoidInterest")}
                  >
                    <TextInput
                      type="number"
                      inputMode="decimal"
                      value={form.paymentToAvoidInterest ?? ""}
                      onChange={(event) =>
                        setNumber("paymentToAvoidInterest", event.target.value)
                      }
                      prefix={form.currency}
                    />
                  </Field>

                  <Field
                    label="Tasa de interes"
                    optional
                    error={fieldError(fieldErrors, "root.interestRate")}
                  >
                    <TextInput
                      type="number"
                      inputMode="decimal"
                      value={form.interestRate ?? ""}
                      onChange={(event) => setNumber("interestRate", event.target.value)}
                      suffix="%"
                    />
                  </Field>

                  <Field
                    label="Anualidad"
                    optional
                    error={fieldError(fieldErrors, "root.annualFee")}
                  >
                    <TextInput
                      type="number"
                      inputMode="decimal"
                      value={form.annualFee ?? ""}
                      onChange={(event) => setNumber("annualFee", event.target.value)}
                      prefix={form.currency}
                    />
                  </Field>
                </FieldGroup>
              ) : null}

              <Field
                label="Notas"
                optional
                error={fieldError(fieldErrors, "root.notes")}
              >
                <TextInput
                  value={form.notes ?? ""}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, notes: event.target.value || null }))
                  }
                  placeholder="Detalles adicionales"
                />
              </Field>
            </div>

            <div className="flex flex-col gap-2 border-t border-border px-5 py-4 sm:flex-row sm:justify-end">
              <Button type="button" variant="ghost" onClick={closeEditor} disabled={pending}>
                Cancelar
              </Button>
              <Button type="button" onClick={submitAccount} disabled={pending}>
                {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
                {editing ? "Guardar cambios" : "Crear cuenta"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {statusTarget ? (
        <div className="fixed inset-0 z-40 flex items-end bg-black/40 p-4 sm:items-center sm:justify-center">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl border border-border bg-background shadow-xl"
          >
            <div className="px-5 py-4">
              <h2 className="text-lg font-semibold text-foreground">
                {statusAction === "inactivate" ? "Inactivar cuenta" : "Reactivar cuenta"}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {statusAction === "inactivate"
                  ? `La cuenta ${statusTarget.name} dejara de aparecer en el listado por defecto y ya no deberia usarse para nuevos movimientos.`
                  : `La cuenta ${statusTarget.name} volvera a estar disponible para uso normal.`}
              </p>
            </div>
            <div className="flex flex-col gap-2 border-t border-border px-5 py-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setStatusTarget(null)}
                disabled={pending}
              >
                Cancelar
              </Button>
              <Button type="button" onClick={confirmStatusChange} disabled={pending}>
                {pending ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
                {statusAction === "inactivate" ? "Confirmar inactivacion" : "Confirmar reactivacion"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
