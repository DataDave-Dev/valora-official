/**
 * Logger estructurado unico de la aplicacion. Emite JSON por linea y redacta
 * de forma recursiva cualquier clave sensible del contexto.
 */

/** Claves a redactar. Siempre en minusculas: la comparacion normaliza la clave. */
const REDACTED_KEYS = new Set([
  "password",
  "token",
  "session",
  "sessiontoken",
  "secret",
  "cookie",
  "authorization",
  "apikey",
]);

function sanitize(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map(sanitize);
  if (typeof value !== "object") return value;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (REDACTED_KEYS.has(k.toLowerCase())) {
      out[k] = "[REDACTED]";
    } else {
      out[k] = sanitize(v);
    }
  }
  return out;
}

export function logEvent(
  event: string,
  context: Record<string, unknown> = {},
): void {
  const sanitized = sanitize(context) as Record<string, unknown>;
  const payload: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    level: "info",
    event,
    ...sanitized,
  };
  console.log(JSON.stringify(payload));
}

export function logError(
  event: string,
  error: unknown,
  context: Record<string, unknown> = {},
): void {
  const message = error instanceof Error ? error.message : String(error);
  const stack = error instanceof Error ? error.stack : undefined;
  const sanitized = sanitize(context) as Record<string, unknown>;
  const payload: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    level: "error",
    event,
    message,
    stack,
    ...sanitized,
  };
  console.error(JSON.stringify(payload));
}
