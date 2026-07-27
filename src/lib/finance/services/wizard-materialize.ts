import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";

import { getDb, type Tx } from "@/lib/db/client";
import {
  bankAccounts,
  budgetCategoryAmounts,
  budgets,
  catalogCategories,
  investments,
  loans,
  savingsGoals,
} from "@/lib/db/schema";

import type {
  BudgetGoalsDraft,
  InvestmentDraft,
  LoanDraft,
  SavingsGoalDraft,
  WizardDraft,
} from "../domain/wizard";
import { currentBudgetMonth } from "../domain/budget";
import { persistAccountsIn } from "./accounts";

export type MaterializeCounts = {
  accounts: number;
  loans: number;
  investments: number;
  budgets: number;
  budgetCategoryAmounts: number;
  goals: number;
};

export type MaterializeResult = {
  /** Draft rewritten with the real row ids, so a re-run updates instead of duplicating. */
  draft: WizardDraft;
  counts: MaterializeCounts;
};

const emptyCounts = (): MaterializeCounts => ({
  accounts: 0,
  loans: 0,
  investments: 0,
  budgets: 0,
  budgetCategoryAmounts: 0,
  goals: 0,
});

function toDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Materializes a wizard draft into the real finance tables.
 *
 * Runs in FK-safe order (accounts before goals, catalog before budget amounts)
 * and returns the draft with every `tmp-...` id replaced by its row id. The
 * caller MUST persist the returned draft: that write-back is what makes a
 * second run update the same rows instead of inserting duplicates.
 */
export function materializeDraftIn(
  tx: Tx,
  userId: string,
  draft: WizardDraft,
): MaterializeResult {
  const counts = emptyCounts();
  const next: WizardDraft = { ...draft };
  const now = new Date();

  // 1. Accounts first — savings goals reference them.
  const accountDrafts = draft.bankAccounts?.accounts ?? [];
  const accountIdMap = persistAccountsIn(tx, userId, accountDrafts);
  counts.accounts = accountDrafts.length;
  if (draft.bankAccounts) {
    next.bankAccounts = {
      ...draft.bankAccounts,
      accounts: accountDrafts.map((account) => ({
        ...account,
        id: account.id ? (accountIdMap.get(account.id) ?? account.id) : undefined,
      })),
    };
  }

  // 2. Loans.
  const loanDrafts = draft.loans?.loans ?? [];
  if (loanDrafts.length > 0) {
    const persisted = loanDrafts.map((loan) => persistLoan(tx, userId, loan, now));
    counts.loans = persisted.length;
    next.loans = { ...draft.loans, loans: persisted };
  }

  // 3. Investments.
  const investmentDrafts = draft.investments?.investments ?? [];
  if (investmentDrafts.length > 0) {
    const persisted = investmentDrafts.map((investment) =>
      persistInvestment(tx, userId, investment, now),
    );
    counts.investments = persisted.length;
    next.investments = { ...draft.investments, investments: persisted };
  }

  // 4. Budget + goals.
  if (draft.budgetGoals) {
    next.budgetGoals = persistBudgetGoals(
      tx,
      userId,
      draft.budgetGoals,
      accountIdMap,
      now,
      counts,
    );
  }

  return { draft: next, counts };
}

function persistLoan(
  tx: Tx,
  userId: string,
  loan: LoanDraft,
  now: Date,
): LoanDraft {
  const fields = {
    name: loan.name,
    lender: loan.lender,
    currency: loan.currency,
    loanType: loan.loanType ?? null,
    notes: loan.notes ?? null,
    outstandingBalance: loan.outstandingBalance,
    originalAmount: loan.originalAmount ?? null,
    interestRate: loan.interestRate ?? null,
    monthlyPayment: loan.monthlyPayment ?? null,
    startDate: toDate(loan.startDate),
    dueDate: toDate(loan.dueDate),
  };

  const existing = loan.id
    ? tx
        .select({ id: loans.id })
        .from(loans)
        .where(and(eq(loans.id, loan.id), eq(loans.userId, userId)))
        .get()
    : undefined;

  if (existing) {
    tx.update(loans)
      .set({ ...fields, updatedAt: now })
      .where(eq(loans.id, existing.id))
      .run();
    return { ...loan, id: existing.id };
  }

  const id = randomUUID();
  tx.insert(loans)
    .values({ id, userId, ...fields, createdAt: now, updatedAt: now })
    .run();
  return { ...loan, id };
}

function persistInvestment(
  tx: Tx,
  userId: string,
  investment: InvestmentDraft,
  now: Date,
): InvestmentDraft {
  const fields = {
    name: investment.name,
    investmentType: investment.investmentType,
    institution: investment.institution,
    currency: investment.currency,
    risk: investment.risk ?? null,
    notes: investment.notes ?? null,
    currentValue: investment.currentValue,
    initialAmount: investment.initialAmount ?? null,
    startDate: toDate(investment.startDate),
    expectedReturn: investment.expectedReturn ?? null,
  };

  const existing = investment.id
    ? tx
        .select({ id: investments.id })
        .from(investments)
        .where(
          and(eq(investments.id, investment.id), eq(investments.userId, userId)),
        )
        .get()
    : undefined;

  if (existing) {
    tx.update(investments)
      .set({ ...fields, updatedAt: now })
      .where(eq(investments.id, existing.id))
      .run();
    return { ...investment, id: existing.id };
  }

  const id = randomUUID();
  tx.insert(investments)
    .values({ id, userId, ...fields, createdAt: now, updatedAt: now })
    .run();
  return { ...investment, id };
}

function persistBudgetGoals(
  tx: Tx,
  userId: string,
  budgetGoals: BudgetGoalsDraft,
  accountIdMap: Map<string, string>,
  now: Date,
  counts: MaterializeCounts,
): BudgetGoalsDraft {
  const next: BudgetGoalsDraft = { ...budgetGoals };

  if (budgetGoals.budget) {
    const { budget } = budgetGoals;
    // One budget per user and month. The draft carries no period, so onboarding
    // materializes it against the month it is completed in; later months start
    // empty until the user creates them from /presupuestos.
    const month = currentBudgetMonth(now);
    const existing = tx
      .select({ id: budgets.id })
      .from(budgets)
      .where(and(eq(budgets.userId, userId), eq(budgets.periodStart, month.periodStart)))
      .get();

    const fields = {
      scope: budget.scope,
      monthlyTotal: budget.monthlyTotal ?? null,
      currency: budget.currency,
      periodStart: month.periodStart,
      periodEnd: month.periodEnd,
    };

    let budgetId: string;
    if (existing) {
      budgetId = existing.id;
      tx.update(budgets)
        .set({ ...fields, updatedAt: now })
        .where(eq(budgets.id, budgetId))
        .run();
    } else {
      budgetId = randomUUID();
      tx.insert(budgets)
        .values({ id: budgetId, userId, ...fields, createdAt: now, updatedAt: now })
        .run();
    }
    counts.budgets = 1;

    // Drop amounts whose category is not in this user's catalog: inserting
    // them would abort the transaction on the FK (foreign_keys = ON).
    const requested = budget.categoryAmounts ?? [];
    const ownedIds =
      requested.length > 0
        ? new Set(
            tx
              .select({ id: catalogCategories.id })
              .from(catalogCategories)
              .where(
                and(
                  eq(catalogCategories.userId, userId),
                  inArray(
                    catalogCategories.id,
                    requested.map((a) => a.categoryId),
                  ),
                ),
              )
              .all()
              .map((row) => row.id),
          )
        : new Set<string>();

    const valid = requested.filter((amount) => ownedIds.has(amount.categoryId));
    for (const amount of valid) {
      tx.insert(budgetCategoryAmounts)
        .values({
          id: randomUUID(),
          budgetId,
          categoryId: amount.categoryId,
          amount: amount.amount,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [budgetCategoryAmounts.budgetId, budgetCategoryAmounts.categoryId],
          set: { amount: amount.amount, updatedAt: now },
        })
        .run();
    }
    counts.budgetCategoryAmounts = valid.length;
    next.budget = { ...budget, categoryAmounts: valid };
  }

  const goalDrafts = budgetGoals.goals ?? [];
  if (goalDrafts.length > 0) {
    next.goals = goalDrafts.map((goal) =>
      persistGoal(tx, userId, goal, accountIdMap, now),
    );
    counts.goals = next.goals.length;
  }

  return next;
}

function persistGoal(
  tx: Tx,
  userId: string,
  goal: SavingsGoalDraft,
  accountIdMap: Map<string, string>,
  now: Date,
): SavingsGoalDraft {
  const linkedAccountId = resolveAccountRef(
    tx,
    userId,
    goal.linkedAccountId,
    accountIdMap,
  );

  const fields = {
    name: goal.name,
    currency: goal.currency,
    notes: goal.notes ?? null,
    targetAmount: goal.targetAmount,
    initialContribution: goal.initialContribution ?? null,
    targetDate: toDate(goal.targetDate),
    linkedAccountId,
  };

  const existing = goal.id
    ? tx
        .select({ id: savingsGoals.id })
        .from(savingsGoals)
        .where(and(eq(savingsGoals.id, goal.id), eq(savingsGoals.userId, userId)))
        .get()
    : undefined;

  if (existing) {
    tx.update(savingsGoals)
      .set({ ...fields, updatedAt: now })
      .where(eq(savingsGoals.id, existing.id))
      .run();
    return { ...goal, id: existing.id, linkedAccountId };
  }

  const id = randomUUID();
  tx.insert(savingsGoals)
    .values({ id, userId, ...fields, createdAt: now, updatedAt: now })
    .run();
  return { ...goal, id, linkedAccountId };
}

/** Maps a draft account reference to a real row, or null when unresolvable. */
function resolveAccountRef(
  tx: Tx,
  userId: string,
  ref: string | null | undefined,
  accountIdMap: Map<string, string>,
): string | null {
  if (!ref) return null;
  const mapped = accountIdMap.get(ref) ?? ref;
  const owned = tx
    .select({ id: bankAccounts.id })
    .from(bankAccounts)
    .where(and(eq(bankAccounts.id, mapped), eq(bankAccounts.userId, userId)))
    .get();
  return owned?.id ?? null;
}

export async function materializeWizardDraft(
  userId: string,
  draft: WizardDraft,
): Promise<MaterializeResult> {
  return getDb().transaction((tx) => materializeDraftIn(tx, userId, draft));
}
