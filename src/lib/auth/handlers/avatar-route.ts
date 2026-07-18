import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSession } from "../services/session";
import { AVATAR_URL, getAvatar, saveAvatar } from "../services/avatar";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);

function unauthorized(): NextResponse {
  return NextResponse.json(
    { ok: false, error: { kind: "unauthorized", message: "Sesion requerida" } },
    { status: 401 },
  );
}

function invalid(message: string): NextResponse {
  return NextResponse.json(
    { ok: false, error: { kind: "validation_error", message } },
    { status: 422 },
  );
}

/** POST /api/profile/avatar — sube el avatar (multipart, campo `file`). */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const session = await getCurrentSession();
  if (!session) return unauthorized();

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return invalid("Cuerpo invalido");
  }

  const file = form.get("file");
  if (!(file instanceof File)) return invalid("Falta el archivo");
  if (!ALLOWED_MIME.has(file.type)) {
    return invalid("Formato no permitido. Usa PNG, JPG o WEBP.");
  }
  if (file.size === 0) return invalid("El archivo esta vacio.");
  if (file.size > MAX_AVATAR_BYTES) return invalid("La imagen supera 2 MB.");

  const bytes = Buffer.from(await file.arrayBuffer());
  await saveAvatar(session.user.id, file.type, bytes);
  return NextResponse.json({ ok: true, image: AVATAR_URL });
}

/** GET /api/profile/avatar — sirve el avatar del usuario de la sesion. */
export async function GET(): Promise<NextResponse> {
  const session = await getCurrentSession();
  if (!session) return unauthorized();

  const avatar = await getAvatar(session.user.id);
  if (!avatar) return new NextResponse(null, { status: 404 });

  return new NextResponse(new Uint8Array(avatar.bytes), {
    status: 200,
    headers: { "Content-Type": avatar.mime, "Cache-Control": "no-store" },
  });
}
