import { spawnSync } from "node:child_process";
import { isAbsolute, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";

const DEFAULT_PATH = "./data/valora.sqlite";
const path = isAbsolute(process.env.SQLITE_PATH ?? DEFAULT_PATH)
  ? process.env.SQLITE_PATH
  : resolve(process.cwd(), process.env.SQLITE_PATH ?? DEFAULT_PATH);

const MASTER = [
  { kind: "income", name: "Salario", icon: "briefcase", color: "#22c55e", position: 0, subs: [
    { name: "Sueldo base", position: 0 },
    { name: "Bonos", position: 1 },
    { name: "Comisiones", position: 2 },
  ]},
  { kind: "income", name: "Ingresos extra", icon: "trending-up", color: "#10b981", position: 1, subs: [
    { name: "Freelance", position: 0 },
    { name: "Ventas", position: 1 },
    { name: "Reembolsos", position: 2 },
  ]},
  { kind: "income", name: "Inversiones", icon: "line-chart", color: "#0ea5e9", position: 2, subs: [
    { name: "Dividendos", position: 0 },
    { name: "Intereses", position: 1 },
  ]},
  { kind: "expense", name: "Vivienda", icon: "home", color: "#f97316", position: 0, subs: [
    { name: "Renta o hipoteca", position: 0 },
    { name: "Servicios", position: 1 },
    { name: "Mantenimiento", position: 2 },
  ]},
  { kind: "expense", name: "Alimentacion", icon: "utensils", color: "#ef4444", position: 1, subs: [
    { name: "Supermercado", position: 0 },
    { name: "Restaurantes", position: 1 },
    { name: "Delivery", position: 2 },
  ]},
  { kind: "expense", name: "Transporte", icon: "car", color: "#8b5cf6", position: 2, subs: [
    { name: "Gasolina", position: 0 },
    { name: "Transporte publico", position: 1 },
    { name: "Mantenimiento", position: 2 },
  ]},
  { kind: "expense", name: "Salud", icon: "heart-pulse", color: "#ec4899", position: 3, subs: [
    { name: "Consultas", position: 0 },
    { name: "Medicamentos", position: 1 },
    { name: "Seguros medicos", position: 2 },
  ]},
  { kind: "expense", name: "Entretenimiento", icon: "gamepad-2", color: "#eab308", position: 4, subs: [
    { name: "Suscripciones", position: 0 },
    { name: "Salidas", position: 1 },
    { name: "Hobbies", position: 2 },
  ]},
  { kind: "expense", name: "Educacion", icon: "graduation-cap", color: "#14b8a6", position: 5, subs: [
    { name: "Cursos", position: 0 },
    { name: "Materiales", position: 1 },
  ]},
  { kind: "expense", name: "Financiero", icon: "landmark", color: "#64748b", position: 6, subs: [
    { name: "Comisiones bancarias", position: 0 },
    { name: "Intereses", position: 1 },
    { name: "Impuestos", position: 2 },
  ]},
];

console.log(`[seed:catalog] DB: ${path}`);

if (process.env.SKIP_MIGRATE !== "1") {
  const migrate = spawnSync("pnpm", ["db:migrate"], { stdio: "inherit" });
  if (migrate.status !== 0) {
    console.error("[seed:catalog] db:migrate fallo");
    process.exit(migrate.status ?? 1);
  }
} else {
  console.log("[seed:catalog] SKIP_MIGRATE=1, salto db:migrate");
}

const db = new Database(path);
db.pragma("foreign_keys = ON");

try {
  const existing = db
    .prepare("SELECT COUNT(*) AS c FROM catalog_categories WHERE is_master = 1")
    .get();

  if (existing.c > 0) {
    console.log(`[seed:catalog] Catalogo maestro ya presente (${existing.c} categorias). Nada que hacer.`);
    process.exit(0);
  }

  const now = Math.floor(Date.now() / 1000);
  const insertCategory = db.prepare(`
    INSERT INTO catalog_categories
      (id, user_id, kind, name, icon, color, position, is_master, created_at, updated_at)
    VALUES (?, NULL, ?, ?, ?, ?, ?, 1, ?, ?)
  `);
  const insertSub = db.prepare(`
    INSERT INTO catalog_subcategories
      (id, category_id, name, position, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const tx = db.transaction(() => {
    let catCount = 0;
    let subCount = 0;
    for (const cat of MASTER) {
      const catId = randomUUID();
      insertCategory.run(catId, cat.kind, cat.name, cat.icon, cat.color, cat.position, now, now);
      catCount += 1;
      for (const sub of cat.subs) {
        insertSub.run(randomUUID(), catId, sub.name, sub.position, now, now);
        subCount += 1;
      }
    }
    return { catCount, subCount };
  });

  const result = tx();
  console.log(`[seed:catalog] Insertadas ${result.catCount} categorias y ${result.subCount} subcategorias master.`);
} finally {
  db.close();
}
