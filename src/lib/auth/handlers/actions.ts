"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  loginWithPassword,
  logout as serviceLogout,
  registerWithPassword,
} from "../services/auth";
import {
  requestPasswordReset,
  resetPasswordWithToken,
} from "../services/recovery";
import { resendVerificationEmail } from "../services/verification";
import { savePreferences } from "../services/preferences";
import {
  validateLoginInput,
  validateRegistrationInput,
} from "@/lib/auth/domain/validation";
import type {
  LoginFormState,
  RegisterFormState,
  RequestResetState,
  ResetPasswordState,
  ResendVerificationState,
  SavePreferencesState,
} from "../client/form-states";

export async function loginAction(
  _prev: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const rememberMe = formData.get("rememberMe") === "on";

  const validationErrors = validateLoginInput({ email, password });
  if (validationErrors.length > 0) {
    return {
      status: "validation_error",
      message: "Datos inválidos",
      errors: validationErrors,
    };
  }

  const result = await loginWithPassword({ email, password, rememberMe });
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

export async function resetPasswordAction(
  _prev: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const token = String(formData.get("token") ?? "").trim();
  const newPassword = String(formData.get("newPassword") ?? "");

  if (!token) {
    return {
      status: "invalid_token",
      message: "Falta el token de recuperación",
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

export async function registerAction(
  _prev: RegisterFormState,
  formData: FormData,
): Promise<RegisterFormState> {
  const firstName = String(formData.get("firstName") ?? "").trim();
  const lastName = String(formData.get("lastName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const termsAccepted = formData.get("terms") === "on";

  const validationErrors = validateRegistrationInput({
    firstName,
    lastName,
    email,
    password,
    confirmPassword,
    termsAccepted,
  });
  if (validationErrors.length > 0) {
    return {
      status: "validation_error",
      message: "Datos inválidos",
      errors: validationErrors,
    };
  }

  const result = await registerWithPassword({
    firstName,
    lastName,
    email,
    password,
  });
  if (result.ok) {
    return { status: "account_created", email: result.email };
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

export async function savePreferencesAction(
  _prev: SavePreferencesState,
  formData: FormData,
): Promise<SavePreferencesState> {
  const skipped = formData.get("skipped") === "true";
  const primaryGoal = String(formData.get("primaryGoal") ?? "");

  if (!skipped) {
    const allowed = ["ahorrar", "mejorar_credito", "organizar_finanzas", "tomar_mejores_decisiones"];
    if (!allowed.includes(primaryGoal)) {
      return {
        status: "validation_error",
        message: "Selecciona un objetivo principal",
      };
    }
  }

  const result = await savePreferences({
    primaryGoal: primaryGoal as
      | "ahorrar"
      | "mejorar_credito"
      | "organizar_finanzas"
      | "tomar_mejores_decisiones",
    skipped,
  });

  if (result.ok) {
    redirect("/wizard");
  }

  const err = result.error;
  return { status: "error", message: err.message };
}
