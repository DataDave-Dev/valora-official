import { relations, sql } from "drizzle-orm";
import {
  blob,
  check,
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
};

export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    emailVerified: integer("email_verified", { mode: "boolean" })
      .notNull()
      .default(false),
    name: text("name").notNull().default(""),
    image: text("image"),
    firstName: text("first_name").notNull().default(""),
    lastName: text("last_name").notNull().default(""),
    firstAccess: integer("first_access", { mode: "boolean" })
      .notNull()
      .default(true),
    preferencesCompletedAt: integer("preferences_completed_at", {
      mode: "timestamp",
    }),
    preferencesSkippedAt: integer("preferences_skipped_at", {
      mode: "timestamp",
    }),
    baseCountry: text("base_country"),
    baseCurrency: text("base_currency"),
    ...timestamps,
  },
  (table) => [uniqueIndex("users_email_unique").on(table.email)],
);

export const userAvatars = sqliteTable("user_avatars", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  mime: text("mime").notNull(),
  bytes: blob("bytes", { mode: "buffer" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const accounts = sqliteTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    password: text("password"),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp" }),
    refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp" }),
    scope: text("scope"),
    ...timestamps,
  },
  (table) => [
    index("accounts_user_id_idx").on(table.userId),
    uniqueIndex("accounts_provider_account_unique").on(
      table.providerId,
      table.accountId,
    ),
  ],
);

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    token: text("token").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    ...timestamps,
  },
  (table) => [
    index("sessions_user_id_idx").on(table.userId),
    uniqueIndex("sessions_token_unique").on(table.token),
    index("sessions_expires_at_idx").on(table.expiresAt),
  ],
);

export const verifications = sqliteTable(
  "verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
    ...timestamps,
  },
  (table) => [
    index("verifications_identifier_idx").on(table.identifier),
    index("verifications_expires_at_idx").on(table.expiresAt),
  ],
);

export const authRateLimits = sqliteTable(
  "auth_rate_limits",
  {
    id: text("id").primaryKey(),
    scope: text("scope").notNull(),
    key: text("key").notNull(),
    count: integer("count").notNull(),
    windowStartedAt: integer("window_started_at", { mode: "timestamp" }).notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("auth_rate_limits_scope_key_unique").on(table.scope, table.key),
    index("auth_rate_limits_expires_at_idx").on(table.expiresAt),
  ],
);

export const financialOnboardingProgress = sqliteTable(
  "financial_onboarding_progress",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reentryFlag: integer("reentry_flag", { mode: "boolean" })
      .notNull()
      .default(true),
    currentStep: text("current_step").notNull().default("country_currency"),
    completedSteps: text("completed_steps").notNull().default("[]"),
    draftData: text("draft_data").notNull().default("{}"),
    finishedAt: integer("finished_at", { mode: "timestamp" }),
    skippedAt: integer("skipped_at", { mode: "timestamp" }),
    ...timestamps,
  },
  (table) => [uniqueIndex("fop_user_unique").on(table.userId)],
);

export const catalogCategories = sqliteTable(
  "catalog_categories",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["income", "expense"] }).notNull(),
    name: text("name").notNull(),
    icon: text("icon"),
    color: text("color"),
    position: integer("position").notNull().default(0),
    isMaster: integer("is_master", { mode: "boolean" }).notNull().default(false),
    ...timestamps,
  },
  (table) => [
    index("catalog_categories_user_id_idx").on(table.userId),
    index("catalog_categories_master_idx").on(table.isMaster, table.kind),
  ],
);

export const catalogSubcategories = sqliteTable(
  "catalog_subcategories",
  {
    id: text("id").primaryKey(),
    categoryId: text("category_id")
      .notNull()
      .references(() => catalogCategories.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    position: integer("position").notNull().default(0),
    ...timestamps,
  },
  (table) => [index("catalog_subcategories_category_id_idx").on(table.categoryId)],
);

export const bankAccounts = sqliteTable(
  "bank_accounts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type", { enum: ["debit", "credit", "savings", "cash"] }).notNull(),
    name: text("name").notNull(),
    institution: text("institution").notNull(),
    currency: text("currency").notNull(),
    alias: text("alias"),
    lastFourDigits: text("last_four_digits"),
    notes: text("notes"),
    currentBalance: real("current_balance"),
    initialBalance: real("initial_balance"),
    statementBalance: real("statement_balance"),
    creditLimit: real("credit_limit"),
    statementClosingDay: integer("statement_closing_day"),
    paymentDueDay: integer("payment_due_day"),
    minimumPayment: real("minimum_payment"),
    paymentToAvoidInterest: real("payment_to_avoid_interest"),
    interestRate: real("interest_rate"),
    annualFee: real("annual_fee"),
    status: text("status", { enum: ["active", "inactive"] })
      .notNull()
      .default("active"),
    inactiveAt: integer("inactive_at", { mode: "timestamp" }),
    ...timestamps,
  },
  (table) => [
    index("bank_accounts_user_id_idx").on(table.userId),
    index("bank_accounts_user_status_name_idx").on(
      table.userId,
      table.status,
      table.name,
    ),
  ],
);

export const movements = sqliteTable(
  "movements",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type", { enum: ["income", "expense"] }).notNull(),
    amount: real("amount").notNull(),
    currency: text("currency").notNull(),
    occurredAt: integer("occurred_at", { mode: "timestamp" }).notNull(),
    accountId: text("account_id")
      .notNull()
      .references(() => bankAccounts.id),
    categoryId: text("category_id")
      .notNull()
      .references(() => catalogCategories.id),
    subcategoryId: text("subcategory_id").references(
      () => catalogSubcategories.id,
    ),
    description: text("description").notNull(),
    notes: text("notes"),
    status: text("status", { enum: ["active", "cancelled"] })
      .notNull()
      .default("active"),
    cancellationReason: text("cancellation_reason"),
    cancelledAt: integer("cancelled_at", { mode: "timestamp" }),
    ...timestamps,
  },
  (table) => [
    index("movements_user_occurred_at_idx").on(table.userId, table.occurredAt),
    index("movements_user_status_occurred_at_idx").on(
      table.userId,
      table.status,
      table.occurredAt,
    ),
    index("movements_user_account_occurred_at_idx").on(
      table.userId,
      table.accountId,
      table.occurredAt,
    ),
    index("movements_user_category_occurred_at_idx").on(
      table.userId,
      table.categoryId,
      table.occurredAt,
    ),
    check("movements_amount_positive", sql`${table.amount} > 0`),
    check(
      "movements_cancellation_state",
      sql`(${table.status} = 'active' AND ${table.cancelledAt} IS NULL AND ${table.cancellationReason} IS NULL) OR (${table.status} = 'cancelled' AND ${table.cancelledAt} IS NOT NULL AND length(trim(${table.cancellationReason})) > 0)`,
    ),
  ],
);

export const loans = sqliteTable(
  "loans",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    lender: text("lender").notNull(),
    currency: text("currency").notNull(),
    loanType: text("loan_type"),
    notes: text("notes"),
    outstandingBalance: real("outstanding_balance").notNull(),
    originalAmount: real("original_amount"),
    interestRate: real("interest_rate"),
    monthlyPayment: real("monthly_payment"),
    startDate: integer("start_date", { mode: "timestamp" }),
    dueDate: integer("due_date", { mode: "timestamp" }),
    ...timestamps,
  },
  (table) => [index("loans_user_id_idx").on(table.userId)],
);

export const investments = sqliteTable(
  "investments",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    investmentType: text("investment_type").notNull(),
    institution: text("institution").notNull(),
    currency: text("currency").notNull(),
    risk: text("risk", { enum: ["low", "medium", "high"] }),
    notes: text("notes"),
    currentValue: real("current_value").notNull(),
    initialAmount: real("initial_amount"),
    startDate: integer("start_date", { mode: "timestamp" }),
    expectedReturn: real("expected_return"),
    ...timestamps,
  },
  (table) => [index("investments_user_id_idx").on(table.userId)],
);

export const budgets = sqliteTable(
  "budgets",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    scope: text("scope", { enum: ["global", "category", "both"] }).notNull(),
    monthlyTotal: real("monthly_total"),
    currency: text("currency").notNull(),
    periodStart: integer("period_start", { mode: "timestamp" }),
    periodEnd: integer("period_end", { mode: "timestamp" }),
    ...timestamps,
  },
  (table) => [
    index("budgets_user_id_idx").on(table.userId),
    // Un presupuesto por usuario y mes. `period_start` es el primer instante del mes en UTC.
    uniqueIndex("budgets_user_period_unique").on(table.userId, table.periodStart),
  ],
);

export const budgetCategoryAmounts = sqliteTable(
  "budget_category_amounts",
  {
    id: text("id").primaryKey(),
    budgetId: text("budget_id")
      .notNull()
      .references(() => budgets.id, { onDelete: "cascade" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => catalogCategories.id, { onDelete: "cascade" }),
    amount: real("amount").notNull(),
    ...timestamps,
  },
  (table) => [
    index("budget_category_amounts_budget_id_idx").on(table.budgetId),
    uniqueIndex("budget_category_amounts_unique").on(table.budgetId, table.categoryId),
  ],
);

export const savingsGoals = sqliteTable(
  "savings_goals",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    currency: text("currency").notNull(),
    notes: text("notes"),
    targetAmount: real("target_amount").notNull(),
    initialContribution: real("initial_contribution"),
    targetDate: integer("target_date", { mode: "timestamp" }),
    linkedAccountId: text("linked_account_id").references(() => bankAccounts.id, {
      onDelete: "set null",
    }),
    ...timestamps,
  },
  (table) => [index("savings_goals_user_id_idx").on(table.userId)],
);

export const usersRelations = relations(users, ({ many }) => ({
  accounts: many(accounts),
  sessions: many(sessions),
  onboardingProgress: many(financialOnboardingProgress),
  catalogCategories: many(catalogCategories),
  bankAccounts: many(bankAccounts),
  movements: many(movements),
  loans: many(loans),
  investments: many(investments),
  budgets: many(budgets),
  savingsGoals: many(savingsGoals),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const financialOnboardingProgressRelations = relations(
  financialOnboardingProgress,
  ({ one }) => ({
    user: one(users, {
      fields: [financialOnboardingProgress.userId],
      references: [users.id],
    }),
  }),
);

export const catalogCategoriesRelations = relations(catalogCategories, ({ one, many }) => ({
  user: one(users, {
    fields: [catalogCategories.userId],
    references: [users.id],
  }),
  subcategories: many(catalogSubcategories),
}));

export const catalogSubcategoriesRelations = relations(
  catalogSubcategories,
  ({ one }) => ({
    category: one(catalogCategories, {
      fields: [catalogSubcategories.categoryId],
      references: [catalogCategories.id],
    }),
  }),
);

export const bankAccountsRelations = relations(bankAccounts, ({ one, many }) => ({
  user: one(users, { fields: [bankAccounts.userId], references: [users.id] }),
  savingsGoals: many(savingsGoals),
  movements: many(movements),
}));

export const movementsRelations = relations(movements, ({ one }) => ({
  user: one(users, { fields: [movements.userId], references: [users.id] }),
  account: one(bankAccounts, {
    fields: [movements.accountId],
    references: [bankAccounts.id],
  }),
  category: one(catalogCategories, {
    fields: [movements.categoryId],
    references: [catalogCategories.id],
  }),
  subcategory: one(catalogSubcategories, {
    fields: [movements.subcategoryId],
    references: [catalogSubcategories.id],
  }),
}));

export const loansRelations = relations(loans, ({ one }) => ({
  user: one(users, { fields: [loans.userId], references: [users.id] }),
}));

export const investmentsRelations = relations(investments, ({ one }) => ({
  user: one(users, { fields: [investments.userId], references: [users.id] }),
}));

export const budgetsRelations = relations(budgets, ({ one, many }) => ({
  user: one(users, { fields: [budgets.userId], references: [users.id] }),
  categoryAmounts: many(budgetCategoryAmounts),
}));

export const budgetCategoryAmountsRelations = relations(
  budgetCategoryAmounts,
  ({ one }) => ({
    budget: one(budgets, {
      fields: [budgetCategoryAmounts.budgetId],
      references: [budgets.id],
    }),
    category: one(catalogCategories, {
      fields: [budgetCategoryAmounts.categoryId],
      references: [catalogCategories.id],
    }),
  }),
);

export const savingsGoalsRelations = relations(savingsGoals, ({ one }) => ({
  user: one(users, { fields: [savingsGoals.userId], references: [users.id] }),
  linkedAccount: one(bankAccounts, {
    fields: [savingsGoals.linkedAccountId],
    references: [bankAccounts.id],
  }),
}));

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;
export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
export type Verification = typeof verifications.$inferSelect;
export type NewVerification = typeof verifications.$inferInsert;
export type AuthRateLimit = typeof authRateLimits.$inferSelect;
export type NewAuthRateLimit = typeof authRateLimits.$inferInsert;
export type FinancialOnboardingProgress = typeof financialOnboardingProgress.$inferSelect;
export type NewFinancialOnboardingProgress = typeof financialOnboardingProgress.$inferInsert;
export type CatalogCategory = typeof catalogCategories.$inferSelect;
export type NewCatalogCategory = typeof catalogCategories.$inferInsert;
export type CatalogSubcategory = typeof catalogSubcategories.$inferSelect;
export type NewCatalogSubcategory = typeof catalogSubcategories.$inferInsert;
export type BankAccount = typeof bankAccounts.$inferSelect;
export type NewBankAccount = typeof bankAccounts.$inferInsert;
export type Movement = typeof movements.$inferSelect;
export type NewMovement = typeof movements.$inferInsert;
export type Loan = typeof loans.$inferSelect;
export type NewLoan = typeof loans.$inferInsert;
export type Investment = typeof investments.$inferSelect;
export type NewInvestment = typeof investments.$inferInsert;
export type Budget = typeof budgets.$inferSelect;
export type NewBudget = typeof budgets.$inferInsert;
export type BudgetCategoryAmount = typeof budgetCategoryAmounts.$inferSelect;
export type NewBudgetCategoryAmount = typeof budgetCategoryAmounts.$inferInsert;
export type SavingsGoal = typeof savingsGoals.$inferSelect;
export type NewSavingsGoal = typeof savingsGoals.$inferInsert;
