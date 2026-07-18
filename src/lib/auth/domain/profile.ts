/**
 * Contrato compartido de perfil, reutilizado por el formulario cliente y el
 * endpoint del servidor. Fuente unica de la forma de datos y de los errores.
 */

/** Error de validacion por campo. Misma forma que usa el wizard. */
export type ProfileFieldError = { field: string; message: string };

/**
 * Valores del formulario de perfil. `email` es solo lectura (se gestiona en
 * Configuracion > Cuenta) y no se envia al servidor.
 */
export type ProfileFormValues = {
  firstName: string;
  lastName: string;
  image: string | null;
  email: string;
  baseCountry: string | null;
  baseCurrency: string | null;
};

/**
 * DTO que el cliente envia al PATCH. Excluye `email` (no editable), `name`
 * (derivado en el servidor) e `image` (el avatar se gestiona por su propio
 * endpoint `/api/profile/avatar`).
 */
export type ProfileUpdateInput = {
  firstName: string;
  lastName: string;
  baseCountry: string | null;
  baseCurrency: string | null;
};
