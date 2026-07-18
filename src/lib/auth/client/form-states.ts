import type { AuthFieldError } from "@/lib/auth/domain/validation";

export type LoginFormState = {
  status: "idle" | "validation_error" | "error" | "unverified" | "rate_limited";
  message?: string;
  errors?: AuthFieldError[];
  email?: string;
};

export const initialLoginFormState: LoginFormState = { status: "idle" };

export type RequestResetState = {
  status: "idle" | "validation_error" | "rate_limited" | "error" | "sent";
  message?: string;
  errors?: AuthFieldError[];
};

export const initialRequestResetState: RequestResetState = { status: "idle" };

export type ResetPasswordState = {
  status:
    | "idle"
    | "validation_error"
    | "invalid_token"
    | "rate_limited"
    | "error"
    | "success";
  message?: string;
  errors?: AuthFieldError[];
};

export const initialResetPasswordState: ResetPasswordState = { status: "idle" };

export type ResendVerificationState = {
  status: "idle" | "validation_error" | "rate_limited" | "error" | "sent";
  message?: string;
  errors?: AuthFieldError[];
};

export const initialResendState: ResendVerificationState = { status: "idle" };

export type RegisterFormState = {
  status:
    | "idle"
    | "validation_error"
    | "unverified"
    | "rate_limited"
    | "error"
    | "account_created";
  message?: string;
  errors?: AuthFieldError[];
  email?: string;
};

export const initialRegisterFormState: RegisterFormState = { status: "idle" };

export type SavePreferencesState = {
  status: "idle" | "validation_error" | "error" | "saved";
  message?: string;
};

export const initialSavePreferencesState: SavePreferencesState = { status: "idle" };
