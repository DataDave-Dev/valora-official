/** Shared contract for movement forms and server-side handlers. */
export const MOVEMENT_TYPES = ["income", "expense"] as const;
export type MovementType = (typeof MOVEMENT_TYPES)[number];

export const MOVEMENT_STATUSES = ["active", "cancelled"] as const;
export type MovementStatus = (typeof MOVEMENT_STATUSES)[number];

export type MovementFieldError = { field: string; message: string };

export type MovementInput = {
  type: MovementType;
  amount: number;
  currency: string;
  occurredAt: string;
  accountId: string;
  categoryId: string;
  subcategoryId: string | null;
  description: string;
  notes: string | null;
};

export type MovementCancellationInput = {
  reason: string;
};

export type MovementListStatus = MovementStatus | "all";

export type MovementCursor = {
  occurredAt: Date;
  id: string;
};

export type MovementListFilters = {
  from: Date | null;
  to: Date | null;
  type: MovementType | null;
  accountId: string | null;
  categoryId: string | null;
  status: MovementListStatus;
  q: string | null;
  limit: number;
  cursor: MovementCursor | null;
};

export const MOVEMENT_DESCRIPTION_MAX = 160;
export const MOVEMENT_NOTES_MAX = 1_000;
export const MOVEMENT_CANCELLATION_REASON_MAX = 500;
export const MOVEMENT_LIST_DEFAULT_LIMIT = 25;
export const MOVEMENT_LIST_MAX_LIMIT = 100;
