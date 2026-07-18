/**
 * Materializes wizard drafts that were never written to the real finance tables.
 *
 * Users who finished onboarding before `materializeDraftIn` existed still have
 * their accounts, loans, investments, budget and goals living only inside
 * `financial_onboarding_progress.draft_data`. This walks those rows and
 * materializes what is missing, rewriting the draft with the real ids so a
 * second run is a no-op instead of a duplicate.
 *
 *   pnpm db:backfill            # dry-run, writes nothing
 *   pnpm db:backfill --apply    # commits
 */
import { eq } from "drizzle-orm";

import { getDb } from "@/lib/db/client";
import { financialOnboardingProgress } from "@/lib/db/schema";
import { parseDraft, serializeDraft } from "@/lib/finance/domain/wizard";
import { materializeDraftIn } from "@/lib/finance/services/wizard-materialize";

const apply = process.argv.includes("--apply");
const tag = apply ? "[backfill]" : "[backfill:dry-run]";

class Rollback extends Error {}

const db = getDb();

const rows = db
  .select()
  .from(financialOnboardingProgress)
  .all()
  .filter((row) => row.finishedAt !== null);

if (rows.length === 0) {
  console.log(`${tag} No hay onboardings finalizados. Nada que hacer.`);
  process.exit(0);
}

console.log(`${tag} ${rows.length} onboarding(s) finalizado(s).`);

let changed = 0;

for (const row of rows) {
  const draft = parseDraft(row.draftData);
  const now = new Date();

  try {
    db.transaction((tx) => {
      const result = materializeDraftIn(tx, row.userId, draft);
      const next = serializeDraft(result.draft);
      const isNoop = next === serializeDraft(draft);

      const summary = Object.entries(result.counts)
        .filter(([, n]) => n > 0)
        .map(([k, n]) => `${k}=${n}`)
        .join(" ");

      if (isNoop) {
        console.log(`${tag} ${row.userId}: ya materializado (${summary || "vacio"}).`);
      } else {
        changed += 1;
        console.log(`${tag} ${row.userId}: ${summary || "sin datos"} -> ids reescritos.`);
      }

      tx.update(financialOnboardingProgress)
        .set({ draftData: next, updatedAt: now })
        .where(eq(financialOnboardingProgress.id, row.id))
        .run();

      // Dry-run: let the work happen so counts are real, then undo it.
      if (!apply) throw new Rollback();
    });
  } catch (err) {
    if (err instanceof Rollback) continue;
    console.error(`${tag} ${row.userId}: FALLO`, err);
    process.exitCode = 1;
  }
}

console.log(
  apply
    ? `${tag} Listo. ${changed} onboarding(s) modificado(s).`
    : `${tag} ${changed} onboarding(s) se modificarian. Corre con --apply para escribir.`,
);
