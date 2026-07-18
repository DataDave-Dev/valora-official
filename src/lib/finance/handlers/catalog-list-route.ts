import { NextResponse, type NextRequest } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth/services/better-auth";
import { listUserCategories } from "../services/catalog";
import type { WizardFailureCode } from "../domain/errors";

export async function GET(_req: NextRequest): Promise<NextResponse> {
  try {
    const hdrs = await headers();
    const session = await auth.api.getSession({ headers: hdrs });
    if (!session) {
      return NextResponse.json(
        { ok: false, error: { kind: "unauthorized", message: "No autenticado" } },
        { status: 401 },
      );
    }
    const userId = session.user.id;
    const list = await listUserCategories(userId);
    return NextResponse.json({
      ok: true,
      categories: list.map((item) => ({
        id: item.category.id,
        name: item.category.name,
        kind: item.category.kind,
        icon: item.category.icon,
        color: item.category.color,
        position: item.category.position,
        subcategories: item.subcategories.map((s) => ({
          id: s.id,
          name: s.name,
          position: s.position,
        })),
      })),
    });
  } catch (err) {
    console.error("[finance.catalog.list] error", err);
    return NextResponse.json(
      { ok: false, error: internalError() },
      { status: 500 },
    );
  }
}

function internalError(): { kind: WizardFailureCode; message: string } {
  return { kind: "internal_error", message: "No pudimos cargar tu catalogo" };
}
