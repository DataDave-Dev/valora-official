"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CatalogDraft, WizardDraft } from "@/lib/finance/domain/wizard";
import { Field, TextInput } from "../components/field";
import { StepHeader } from "../components/step-header";

export type CategoryItem = {
  id: string;
  name: string;
  kind: "income" | "expense";
  subcategories: Array<{ id: string; name: string }>;
};

export type StepCatalogProps = {
  initial: CatalogDraft | undefined;
  onAdvance: (draft: WizardDraft) => void;
  onSaveDraft: (draft: WizardDraft) => Promise<boolean>;
  onSkip: () => void;
  isSubmitting: boolean;
};

const NEW_CATEGORY_ID = "new-category";

export function StepCatalog({
  initial,
  onAdvance,
  onSaveDraft,
  onSkip,
  isSubmitting,
}: StepCatalogProps) {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [originalCategories, setOriginalCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmingSkip, setConfirmingSkip] = useState(false);
  const [showAddIncome, setShowAddIncome] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [newName, setNewName] = useState("");
  const [newSubFor, setNewSubFor] = useState<string | null>(null);
  const [newSubName, setNewSubName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [editingSubName, setEditingSubName] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/finance/catalog", { cache: "no-store" });
        const json = (await res.json()) as {
          ok: boolean;
          categories?: CategoryItem[];
          error?: { message: string };
        };
        if (!active) return;
        if (!json.ok || !json.categories) {
          setError(json.error?.message ?? "No pudimos cargar el catalogo");
        } else {
          setCategories(json.categories);
          setOriginalCategories(json.categories);
        }
      } catch {
        if (!active) return;
        setError("No pudimos cargar el catalogo");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const grouped = useMemo(() => {
    const income: CategoryItem[] = [];
    const expense: CategoryItem[] = [];
    for (const c of categories) {
      if (c.kind === "income") income.push(c);
      else expense.push(c);
    }
    return { income, expense };
  }, [categories]);

  function buildCustomizations(next: CategoryItem[]): {
    customizations: NonNullable<CatalogDraft["customizations"]>;
    subcategoryChanges: NonNullable<CatalogDraft["subcategoryChanges"]>;
  } {
    const customizations: NonNullable<CatalogDraft["customizations"]> = [];
    const subcategoryChanges: NonNullable<CatalogDraft["subcategoryChanges"]> = [];

    for (const cat of next) {
      if (cat.id.startsWith(NEW_CATEGORY_ID)) {
        customizations.push({
          categoryId: cat.id,
          action: "create",
          name: cat.name,
          kind: cat.kind,
        });
      } else {
        const original = originalCategories.find((c) => c.id === cat.id);
        if (original && original.name !== cat.name) {
          customizations.push({
            categoryId: cat.id,
            action: "update",
            name: cat.name,
            kind: cat.kind,
          });
        }
        for (const sub of cat.subcategories) {
          if (sub.id.startsWith("new-sub-")) {
            subcategoryChanges.push({
              id: sub.id,
              categoryId: cat.id,
              action: "create",
              name: sub.name,
            });
          } else if (original) {
            const origSub = original.subcategories.find((s) => s.id === sub.id);
            if (origSub && origSub.name !== sub.name) {
              subcategoryChanges.push({
                id: sub.id,
                categoryId: cat.id,
                action: "update",
                name: sub.name,
              });
            }
          }
        }
        for (const origSub of original?.subcategories ?? []) {
          if (!cat.subcategories.find((s) => s.id === origSub.id)) {
            subcategoryChanges.push({
              id: origSub.id,
              categoryId: cat.id,
              action: "delete",
            });
          }
        }
      }
    }
    for (const orig of originalCategories) {
      if (!next.find((c) => c.id === orig.id)) {
        customizations.push({
          categoryId: orig.id,
          action: "delete",
        });
      }
    }
    return { customizations, subcategoryChanges };
  }

  function handleAddCategory(kind: "income" | "expense"): void {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setCategories((prev) => [
      ...prev,
      {
        id: `${NEW_CATEGORY_ID}-${kind}-${Date.now()}`,
        name: trimmed,
        kind,
        subcategories: [],
      },
    ]);
    setNewName("");
    setShowAddIncome(false);
    setShowAddExpense(false);
  }

  function handleDeleteCategory(id: string): void {
    setCategories((prev) => prev.filter((c) => c.id !== id));
  }

  function handleAddSubcategory(categoryId: string): void {
    const trimmed = newSubName.trim();
    if (!trimmed) return;
    setCategories((prev) =>
      prev.map((c) =>
        c.id === categoryId
          ? {
              ...c,
              subcategories: [
                ...c.subcategories,
                { id: `new-sub-${Date.now()}`, name: trimmed },
              ],
            }
          : c,
      ),
    );
    setNewSubName("");
    setNewSubFor(null);
  }

  function handleDeleteSubcategory(categoryId: string, subId: string): void {
    setCategories((prev) =>
      prev.map((c) =>
        c.id === categoryId
          ? { ...c, subcategories: c.subcategories.filter((s) => s.id !== subId) }
          : c,
      ),
    );
  }

  function handleStartEdit(cat: CategoryItem): void {
    setEditingId(cat.id);
    setEditingName(cat.name);
  }

  function handleCommitEdit(): void {
    if (!editingId) return;
    const trimmed = editingName.trim();
    if (!trimmed) return;
    setCategories((prev) =>
      prev.map((c) => (c.id === editingId ? { ...c, name: trimmed } : c)),
    );
    setEditingId(null);
    setEditingName("");
  }

  function handleStartEditSub(sub: { id: string; name: string }): void {
    setEditingSubId(sub.id);
    setEditingSubName(sub.name);
  }

  function handleCommitEditSub(): void {
    if (!editingSubId) return;
    const trimmed = editingSubName.trim();
    if (!trimmed) return;
    setCategories((prev) =>
      prev.map((c) => ({
        ...c,
        subcategories: c.subcategories.map((s) =>
          s.id === editingSubId ? { ...s, name: trimmed } : s,
        ),
      })),
    );
    setEditingSubId(null);
    setEditingSubName("");
  }

  async function handleSubmit(): Promise<void> {
    const { customizations, subcategoryChanges } = buildCustomizations(categories);
    onAdvance({ catalog: { customizations, subcategoryChanges } });
  }

  async function handleSaveDraft(): Promise<void> {
    const { customizations, subcategoryChanges } = buildCustomizations(categories);
    await onSaveDraft({ catalog: { customizations, subcategoryChanges } });
  }

  void initial;

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        <span>Cargando catalogo...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <StepHeader
        title="Tu catalogo"
        description="Empezamos con una base que ya usamos como ejemplo. Edita, agrega o elimina segun como organizas tu dinero."
      />

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      <CategoryGroup
        title="Ingresos"
        items={grouped.income}
        showAdd={showAddIncome}
        setShowAdd={setShowAddIncome}
        newName={newName}
        setNewName={setNewName}
        onAdd={() => handleAddCategory("income")}
        onDelete={handleDeleteCategory}
        editingId={editingId}
        editingName={editingName}
        setEditingName={setEditingName}
        onStartEdit={handleStartEdit}
        onCommitEdit={handleCommitEdit}
        newSubFor={newSubFor}
        setNewSubFor={setNewSubFor}
        newSubName={newSubName}
        setNewSubName={setNewSubName}
        onAddSub={handleAddSubcategory}
        onDeleteSub={handleDeleteSubcategory}
        editingSubId={editingSubId}
        editingSubName={editingSubName}
        setEditingSubName={setEditingSubName}
        onStartEditSub={handleStartEditSub}
        onCommitEditSub={handleCommitEditSub}
      />

      <CategoryGroup
        title="Egresos"
        items={grouped.expense}
        showAdd={showAddExpense}
        setShowAdd={setShowAddExpense}
        newName={newName}
        setNewName={setNewName}
        onAdd={() => handleAddCategory("expense")}
        onDelete={handleDeleteCategory}
        editingId={editingId}
        editingName={editingName}
        setEditingName={setEditingName}
        onStartEdit={handleStartEdit}
        onCommitEdit={handleCommitEdit}
        newSubFor={newSubFor}
        setNewSubFor={setNewSubFor}
        newSubName={newSubName}
        setNewSubName={setNewSubName}
        onAddSub={handleAddSubcategory}
        onDeleteSub={handleDeleteSubcategory}
        editingSubId={editingSubId}
        editingSubName={editingSubName}
        setEditingSubName={setEditingSubName}
        onStartEditSub={handleStartEditSub}
        onCommitEditSub={handleCommitEditSub}
      />

      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-end">
        {confirmingSkip ? (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2">
            <span className="text-sm text-muted-foreground">
              Saltar este paso?
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onSkip}
              disabled={isSubmitting}
            >
              Si, saltar
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setConfirmingSkip(false)}
              disabled={isSubmitting}
            >
              Volver
            </Button>
          </div>
        ) : (
          <>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setConfirmingSkip(true)}
              disabled={isSubmitting}
            >
              Omitir por ahora
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleSaveDraft}
              disabled={isSubmitting}
            >
              Guardar borrador
            </Button>
            <Button type="button" onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin" aria-hidden="true" />
                  Guardando...
                </>
              ) : (
                "Continuar"
              )}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

type CategoryGroupProps = {
  title: string;
  items: CategoryItem[];
  showAdd: boolean;
  setShowAdd: (v: boolean) => void;
  newName: string;
  setNewName: (v: string) => void;
  onAdd: () => void;
  onDelete: (id: string) => void;
  editingId: string | null;
  editingName: string;
  setEditingName: (v: string) => void;
  onStartEdit: (cat: CategoryItem) => void;
  onCommitEdit: () => void;
  newSubFor: string | null;
  setNewSubFor: (id: string | null) => void;
  newSubName: string;
  setNewSubName: (v: string) => void;
  onAddSub: (categoryId: string) => void;
  onDeleteSub: (categoryId: string, subId: string) => void;
  editingSubId: string | null;
  editingSubName: string;
  setEditingSubName: (v: string) => void;
  onStartEditSub: (sub: { id: string; name: string }) => void;
  onCommitEditSub: () => void;
};

function CategoryGroup({
  title,
  items,
  showAdd,
  setShowAdd,
  newName,
  setNewName,
  onAdd,
  onDelete,
  editingId,
  editingName,
  setEditingName,
  onStartEdit,
  onCommitEdit,
  newSubFor,
  setNewSubFor,
  newSubName,
  setNewSubName,
  onAddSub,
  onDeleteSub,
  editingSubId,
  editingSubName,
  setEditingSubName,
  onStartEditSub,
  onCommitEditSub,
}: CategoryGroupProps) {
  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <header className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <p className="text-xs text-muted-foreground">
            {items.length} {items.length === 1 ? "categoria" : "categorias"}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowAdd(!showAdd)}
        >
          <Plus className="size-3.5" aria-hidden="true" />
          Agregar
        </Button>
      </header>

      {showAdd && (
        <div className="mb-4 rounded-lg border border-dashed border-border bg-muted/30 p-3">
          <Field label="Nueva categoria">
            <TextInput
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ej. Freelance"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") onAdd();
                if (e.key === "Escape") {
                  setShowAdd(false);
                  setNewName("");
                }
              }}
            />
          </Field>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={onAdd}
              disabled={!newName.trim()}
            >
              Agregar
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowAdd(false);
                setNewName("");
              }}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}

      <ul className="space-y-3">
        {items.length === 0 && (
          <li className="rounded-lg border border-dashed border-border bg-muted/20 px-4 py-6 text-center text-xs text-muted-foreground">
            Sin categorias. Usa el boton Agregar para crear una.
          </li>
        )}
        {items.map((cat) => (
          <li
            key={cat.id}
            className="rounded-lg border border-border bg-background/40 p-3"
          >
            <div className="flex items-center justify-between gap-3">
              {editingId === cat.id ? (
                <TextInput
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  onBlur={onCommitEdit}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") onCommitEdit();
                    if (e.key === "Escape") {
                      setEditingName(cat.name);
                      onCommitEdit();
                    }
                  }}
                  className="flex-1"
                  autoFocus
                />
              ) : (
                <button
                  type="button"
                  onClick={() => onStartEdit(cat)}
                  className="flex-1 text-left text-sm font-medium text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm"
                >
                  {cat.name}
                </button>
              )}
              <div className="flex items-center gap-2">
                {editingId !== cat.id && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onStartEdit(cat)}
                    aria-label={`Editar ${cat.name}`}
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onDelete(cat.id)}
                  aria-label={`Eliminar ${cat.name}`}
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
            <ul className="mt-3 space-y-1.5 pl-3">
              {cat.subcategories.map((sub) => (
                <li
                  key={sub.id}
                  className="group flex items-center justify-between gap-2 rounded-sm border-l-2 border-border pl-3 py-1 text-xs text-muted-foreground"
                >
                  {editingSubId === sub.id ? (
                    <TextInput
                      value={editingSubName}
                      onChange={(e) => setEditingSubName(e.target.value)}
                      onBlur={onCommitEditSub}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") onCommitEditSub();
                        if (e.key === "Escape") {
                          setEditingSubName(sub.name);
                          onCommitEditSub();
                        }
                      }}
                      className="flex-1 h-7 text-xs"
                      autoFocus
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => onStartEditSub(sub)}
                      className="flex-1 text-left hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm"
                    >
                      {sub.name}
                    </button>
                  )}
                  <div className="flex items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                    {editingSubId !== sub.id && (
                      <button
                        type="button"
                        onClick={() => onStartEditSub(sub)}
                        className="text-muted-foreground hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm"
                        aria-label={`Editar ${sub.name}`}
                      >
                        <Pencil className="size-3" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteSub(cat.id, sub.id)}
                      className="text-muted-foreground hover:text-destructive focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm"
                      aria-label={`Eliminar ${sub.name}`}
                    >
                      <Trash2 className="size-3" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
              {newSubFor === cat.id ? (
                <li className="flex items-center gap-2 pt-1">
                  <TextInput
                    value={newSubName}
                    onChange={(e) => setNewSubName(e.target.value)}
                    placeholder="Nueva subcategoria"
                    className="flex-1"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter") onAddSub(cat.id);
                      if (e.key === "Escape") {
                        setNewSubFor(null);
                        setNewSubName("");
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onAddSub(cat.id)}
                    disabled={!newSubName.trim()}
                  >
                    Agregar
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setNewSubFor(null);
                      setNewSubName("");
                    }}
                  >
                    Cancelar
                  </Button>
                </li>
              ) : (
                <li>
                  <button
                    type="button"
                    onClick={() => setNewSubFor(cat.id)}
                    className={cn(
                      "inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm",
                    )}
                  >
                    <Plus className="size-3" aria-hidden="true" />
                    Agregar subcategoria
                  </button>
                </li>
              )}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
