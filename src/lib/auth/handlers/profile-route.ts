import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSession } from "../services/session";
import { updateUserProfile } from "../services/profile";
import { validateProfileInput } from "../domain/profile-validation";

/**
 * PATCH /api/profile — reautentica la sesion, revalida la entrada y persiste
 * solo los campos de perfil del usuario autenticado. Ignora cualquier userId
 * que venga en el cuerpo: la identidad la fija la sesion.
 */
export async function PATCH(req: NextRequest): Promise<NextResponse> {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: { kind: "unauthorized", message: "Sesion requerida" } },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: { kind: "validation_error", message: "Cuerpo invalido" } },
      { status: 422 },
    );
  }

  const validation = validateProfileInput(body);
  if (!validation.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          kind: "validation_error",
          message: "Revisa los datos del perfil",
          fields: validation.errors,
        },
      },
      { status: 422 },
    );
  }

  const profile = await updateUserProfile(session.user.id, validation.value);
  if (!profile) {
    return NextResponse.json(
      { ok: false, error: { kind: "not_found", message: "Usuario no encontrado" } },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true, profile });
}
