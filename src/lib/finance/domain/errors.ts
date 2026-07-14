export type WizardFailureCode =
  | "validation_error"
  | "unauthorized"
  | "not_found"
  | "conflict"
  | "internal_error";

export type WizardFieldError = {
  field: string;
  message: string;
};

export type WizardFailure = {
  kind: WizardFailureCode;
  message: string;
  fields?: WizardFieldError[];
};

export const WIZARD_INTERNAL_ERROR: WizardFailure = {
  kind: "internal_error",
  message: "No pudimos guardar el progreso. Intenta de nuevo.",
};

export const WIZARD_NOT_AUTHENTICATED: WizardFailure = {
  kind: "unauthorized",
  message: "Tu sesion expiro. Inicia sesion para continuar.",
};

export const WIZARD_VALIDATION_ERROR: WizardFailure = {
  kind: "validation_error",
  message: "Revisa los datos ingresados.",
};

export function toWizardFailure(error: unknown): WizardFailure {
  if (error instanceof WizardServiceError) {
    return error.failure;
  }
  if (error instanceof Error) {
    const name = error.name.toLowerCase();
    if (name === "syntaxerror" || name === "typeerror") {
      return {
        kind: "validation_error",
        message: "Los datos enviados no tienen un formato valido.",
      };
    }
  }
  return WIZARD_INTERNAL_ERROR;
}

export class WizardServiceError extends Error {
  readonly failure: WizardFailure;
  constructor(failure: WizardFailure) {
    super(failure.message);
    this.name = "WizardServiceError";
    this.failure = failure;
  }
}

export function wizardFailure(failure: WizardFailure): never {
  throw new WizardServiceError(failure);
}
