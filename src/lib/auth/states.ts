"use client";

import { useReducer } from "react";

export type AuthFieldError = {
  field: string;
  message: string;
};

export type AuthState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "success"; destination: string }
  | { kind: "validation_error"; errors: AuthFieldError[] }
  | { kind: "unverified"; email: string }
  | { kind: "onboarding_pending"; email: string };

export type AuthAction =
  | { type: "submit" }
  | { type: "validation_failed"; errors: AuthFieldError[] }
  | { type: "server_error"; message: string }
  | { type: "success"; destination: string }
  | { type: "dismiss_error" }
  | { type: "reset" }
  | { type: "unverified"; email: string }
  | { type: "onboarding_pending"; email: string };

export const initialAuthState: AuthState = { kind: "idle" };

export function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case "submit":
      return { kind: "loading" };
    case "validation_failed":
      return { kind: "validation_error", errors: action.errors };
    case "server_error":
      return { kind: "error", message: action.message };
    case "success":
      return { kind: "success", destination: action.destination };
    case "dismiss_error":
      if (state.kind === "error" || state.kind === "unverified") {
        return { kind: "idle" };
      }
      return state;
    case "reset":
      return { kind: "idle" };
    case "unverified":
      return { kind: "unverified", email: action.email };
    case "onboarding_pending":
      return { kind: "onboarding_pending", email: action.email };
  }
}

export function useAuthState() {
  return useReducer(authReducer, initialAuthState);
}
