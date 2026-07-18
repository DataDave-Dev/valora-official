import type { AuthFieldError } from "../client/states";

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
    errors.push({ field: "email", message: "Email no válido" });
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
    errors.push({ field: "password", message: "Ingresa tu contraseña" });
  }

  return errors;
}

export function validateRegistrationInput(input: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  termsAccepted: boolean;
}): AuthFieldError[] {
  const errors: AuthFieldError[] = [];

  if (input.firstName.trim() === "") {
    errors.push({ field: "firstName", message: "Ingresa tu nombre" });
  }
  if (input.lastName.trim() === "") {
    errors.push({ field: "lastName", message: "Ingresa tus apellidos" });
  }

  errors.push(...validateEmail(input.email));

  if (input.password === "") {
    errors.push({ field: "password", message: "Ingresa una contraseña" });
  } else {
    errors.push(...validatePasswordStrength(input.password).map((e) => ({
      field: "password",
      message: e.message,
    })));
  }

  if (input.confirmPassword === "") {
    errors.push({
      field: "confirmPassword",
      message: "Confirma tu contraseña",
    });
  } else if (input.password !== input.confirmPassword) {
    errors.push({
      field: "confirmPassword",
      message: "Las contraseñas no coinciden",
    });
  }

  if (!input.termsAccepted) {
    errors.push({
      field: "terms",
      message: "Debes aceptar los términos y la política de privacidad",
    });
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
      message: "Debe incluir al menos una mayúscula",
    });
  }
  if (!LOWERCASE_REGEX.test(password)) {
    errors.push({
      field: "password",
      message: "Debe incluir al menos una minúscula",
    });
  }
  if (!DIGIT_REGEX.test(password)) {
    errors.push({
      field: "password",
      message: "Debe incluir al menos un número",
    });
  }
  if (!SPECIAL_REGEX.test(password)) {
    errors.push({
      field: "password",
      message: "Debe incluir al menos un carácter especial",
    });
  }

  return errors;
}

export type PasswordRuleCheck = {
  label: string;
  met: boolean;
};

export function checkPasswordRules(password: string): PasswordRuleCheck[] {
  return [
    {
      label: `Minimo ${MIN_PASSWORD_LENGTH} caracteres`,
      met: password.length >= MIN_PASSWORD_LENGTH,
    },
    { label: "Una mayuscula", met: UPPERCASE_REGEX.test(password) },
    { label: "Una minuscula", met: LOWERCASE_REGEX.test(password) },
    { label: "Un numero", met: DIGIT_REGEX.test(password) },
    { label: "Un simbolo", met: SPECIAL_REGEX.test(password) },
  ];
}
