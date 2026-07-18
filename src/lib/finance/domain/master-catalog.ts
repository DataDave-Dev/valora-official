export type MasterCategoryKind = "income" | "expense";

export type MasterCategorySeed = {
  name: string;
  icon: string;
  color: string;
  position: number;
  subcategories: ReadonlyArray<{ name: string; position: number }>;
};

export const MASTER_CATALOG: ReadonlyArray<MasterCategorySeed> = [
  {
    name: "Salario",
    icon: "briefcase",
    color: "#22c55e",
    position: 0,
    subcategories: [
      { name: "Sueldo base", position: 0 },
      { name: "Bonos", position: 1 },
      { name: "Comisiones", position: 2 },
    ],
  },
  {
    name: "Ingresos extra",
    icon: "trending-up",
    color: "#10b981",
    position: 1,
    subcategories: [
      { name: "Freelance", position: 0 },
      { name: "Ventas", position: 1 },
      { name: "Reembolsos", position: 2 },
    ],
  },
  {
    name: "Inversiones",
    icon: "line-chart",
    color: "#0ea5e9",
    position: 2,
    subcategories: [
      { name: "Dividendos", position: 0 },
      { name: "Intereses", position: 1 },
    ],
  },
  {
    name: "Vivienda",
    icon: "home",
    color: "#f97316",
    position: 0,
    subcategories: [
      { name: "Renta o hipoteca", position: 0 },
      { name: "Servicios", position: 1 },
      { name: "Mantenimiento", position: 2 },
    ],
  },
  {
    name: "Alimentacion",
    icon: "utensils",
    color: "#ef4444",
    position: 1,
    subcategories: [
      { name: "Supermercado", position: 0 },
      { name: "Restaurantes", position: 1 },
      { name: "Delivery", position: 2 },
    ],
  },
  {
    name: "Transporte",
    icon: "car",
    color: "#8b5cf6",
    position: 2,
    subcategories: [
      { name: "Gasolina", position: 0 },
      { name: "Transporte publico", position: 1 },
      { name: "Mantenimiento", position: 2 },
    ],
  },
  {
    name: "Salud",
    icon: "heart-pulse",
    color: "#ec4899",
    position: 3,
    subcategories: [
      { name: "Consultas", position: 0 },
      { name: "Medicamentos", position: 1 },
      { name: "Seguros medicos", position: 2 },
    ],
  },
  {
    name: "Entretenimiento",
    icon: "gamepad-2",
    color: "#eab308",
    position: 4,
    subcategories: [
      { name: "Suscripciones", position: 0 },
      { name: "Salidas", position: 1 },
      { name: "Hobbies", position: 2 },
    ],
  },
  {
    name: "Educacion",
    icon: "graduation-cap",
    color: "#14b8a6",
    position: 5,
    subcategories: [
      { name: "Cursos", position: 0 },
      { name: "Materiales", position: 1 },
    ],
  },
  {
    name: "Financiero",
    icon: "landmark",
    color: "#64748b",
    position: 6,
    subcategories: [
      { name: "Comisiones bancarias", position: 0 },
      { name: "Intereses", position: 1 },
      { name: "Impuestos", position: 2 },
    ],
  },
];

export const MASTER_INCOME_CATEGORIES = MASTER_CATALOG.slice(0, 3);
export const MASTER_EXPENSE_CATEGORIES = MASTER_CATALOG.slice(3);
