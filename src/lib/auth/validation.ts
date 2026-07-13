import type { AuthFieldError } from "./states";

export type { AuthFieldError };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UPPERCASE_REGEX = /[A-Z]/;
const LOWERCASE_REGEX = /[a-z]/;
const DIGIT_REGEX = /[0-9]/;
const SPECIAL_REGEX = /[^A-Za-z0-9\s]/;
export const MIN_PASSWORD_LENGTH = 8;

export function validateEmail(email: string): AuthFieldError[] {
  const errors: AuthFieldError[] = [];
  const trimmed = email.trim();

  if (trimmed === "") {
    errors.push({ field: "email", message: "Ingresa tu email" });
  } else if (!EMAIL_REGEX.test(trimmed)) {
    errors.push({ field: "email", message: "Email no valido" });
  }

  return errors;
}

export function validateLoginInput(input: {
  email: string;
  password: string;
}): AuthFieldError[] {
  const errors: AuthFieldError[] = [
    ...validateEmail(input.email),
  ];

  if (input.password === "") {
    errors.push({ field: "password", message: "Ingresa tu contrasena" });
  }

  return errors;
}

export function validatePasswordStrength(
  password: string,
): AuthFieldError[] {
  const errors: AuthFieldError[] = [];

  if (password.length < MIN_PASSWORD_LENGTH) {
    errors.push({
      field: "password",
      message: `Minimo ${MIN_PASSWORD_LENGTH} caracteres`,
    });
  }
  if (!UPPERCASE_REGEX.test(password)) {
    errors.push({
      field: "password",
      message: "Debe incluir al menos una mayuscula",
    });
  }
  if (!LOWERCASE_REGEX.test(password)) {
    errors.push({
      field: "password",
      message: "Debe incluir al menos una minuscula",
    });
  }
  if (!DIGIT_REGEX.test(password)) {
    errors.push({
      field: "password",
      message: "Debe incluir al menos un numero",
    });
  }
  if (!SPECIAL_REGEX.test(password)) {
    errors.push({
      field: "password",
      message: "Debe incluir al menos un caracter especial",
    });
  }

  return errors;
}
