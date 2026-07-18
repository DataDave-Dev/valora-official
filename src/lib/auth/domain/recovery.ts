import type { AuthFieldError } from "@/lib/auth/domain/validation";

export type RecoveryFailureCode =
  | "validation_error"
  | "invalid_token"
  | "rate_limited"
  | "internal_error";

export type RecoveryFailure = {
  kind: RecoveryFailureCode;
  message: string;
  fields?: AuthFieldError[];
};

export type RecoveryResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: RecoveryFailure };
