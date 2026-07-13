"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  loginWithPassword,
  logout as serviceLogout,
} from "../services/auth";
import {
  requestPasswordReset,
  resetPasswordWithToken,
} from "../services/recovery";
import { resendVerificationEmail } from "../services/verification";
import {
  validateLoginInput,
  type AuthFieldError,
} from "@/lib/auth/validation";

export type LoginFormState = {
  status: "idle" | "validation_error" | "error" | "unverified" | "rate_limited";
  message?: string;
  errors?: AuthFieldError[];
  email?: string;
};

export const initialLoginFormState: LoginFormState = { status: "idle" };

export async function loginAction(
  _prev: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const validationErrors = validateLoginInput({ email, password });
  if (validationErrors.length > 0) {
    return {
      status: "validation_error",
      message: "Datos invalidos",
      errors: validationErrors,
    };
  }

  const result = await loginWithPassword({ email, password });
  if (result.ok) {
    redirect(result.session.destination);
  }
  const err = result.error;
  if (err.kind === "validation_error") {
    return {
      status: "validation_error",
      message: err.message,
      errors: err.fields ?? [],
    };
  }
  if (err.kind === "unverified") {
    return {
      status: "unverified",
      message: err.message,
      email: err.email ?? email,
    };
  }
  if (err.kind === "rate_limited") {
    return { status: "rate_limited", message: err.message };
  }
  return { status: "error", message: err.message };
}

export type RequestResetState = {
  status: "idle" | "validation_error" | "rate_limited" | "error" | "sent";
  message?: string;
  errors?: AuthFieldError[];
};

export const initialRequestResetState: RequestResetState = { status: "idle" };

export async function requestPasswordResetAction(
  _prev: RequestResetState,
  formData: FormData,
): Promise<RequestResetState> {
  const email = String(formData.get("email") ?? "").trim();
  const result = await requestPasswordReset(email);
  if (result.ok) {
    return { status: "sent" };
  }
  const err = result.error;
  if (err.kind === "validation_error") {
    return {
      status: "validation_error",
      message: err.message,
      errors: err.fields ?? [],
    };
  }
  if (err.kind === "rate_limited") {
    return { status: "rate_limited", message: err.message };
  }
  return { status: "error", message: err.message };
}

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

export async function resetPasswordAction(
  _prev: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const token = String(formData.get("token") ?? "").trim();
  const newPassword = String(formData.get("newPassword") ?? "");

  if (!token) {
    return {
      status: "invalid_token",
      message: "Falta el token de recuperacion",
    };
  }

  const result = await resetPasswordWithToken(token, newPassword);
  if (result.ok) {
    redirect("/login?recuperado=1");
  }
  const err = result.error;
  if (err.kind === "validation_error") {
    return {
      status: "validation_error",
      message: err.message,
      errors: err.fields ?? [],
    };
  }
  if (err.kind === "invalid_token") {
    return { status: "invalid_token", message: err.message };
  }
  if (err.kind === "rate_limited") {
    return { status: "rate_limited", message: err.message };
  }
  return { status: "error", message: err.message };
}

export type ResendVerificationState = {
  status: "idle" | "validation_error" | "rate_limited" | "error" | "sent";
  message?: string;
  errors?: AuthFieldError[];
};

export const initialResendState: ResendVerificationState = { status: "idle" };

export async function resendVerificationAction(
  _prev: ResendVerificationState,
  formData: FormData,
): Promise<ResendVerificationState> {
  const email = String(formData.get("email") ?? "").trim();
  const result = await resendVerificationEmail(email);
  if (result.ok) {
    return { status: "sent" };
  }
  const err = result.error;
  if (err.kind === "validation_error") {
    return {
      status: "validation_error",
      message: err.message,
      errors: err.fields ?? [],
    };
  }
  if (err.kind === "rate_limited") {
    return { status: "rate_limited", message: err.message };
  }
  return { status: "error", message: err.message };
}

export async function logoutAction(): Promise<void> {
  await serviceLogout();
  revalidatePath("/");
  redirect("/login");
}
