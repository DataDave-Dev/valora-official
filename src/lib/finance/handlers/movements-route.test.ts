import { afterEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";

const getCurrentSession = vi.fn();
const createMovement = vi.fn();
const listMovements = vi.fn();

vi.mock("@/lib/auth/services/session", () => ({
  getCurrentSession: () => getCurrentSession(),
}));
vi.mock("../services/movements", () => ({
  createMovement: (userId: string, input: unknown) => createMovement(userId, input),
  listMovements: (userId: string, filters: unknown) => listMovements(userId, filters),
}));

function request(url: string, body?: unknown): NextRequest {
  return {
    url,
    json: async () => body,
  } as unknown as NextRequest;
}

const validInput = {
  type: "expense",
  amount: 120,
  currency: "MXN",
  occurredAt: "2026-07-17T12:00:00.000Z",
  accountId: "account-u1",
  categoryId: "expense-u1",
  subcategoryId: null,
  description: "Despensa",
  notes: null,
};

describe("/api/movimientos", () => {
  afterEach(() => vi.clearAllMocks());

  it("requires a session before reading or writing movements", async () => {
    getCurrentSession.mockResolvedValue(null);
    const { GET, POST } = await import("./movements-route");

    expect((await GET(request("https://valora.test/api/movimientos"))).status).toBe(401);
    expect((await POST(request("https://valora.test/api/movimientos", validInput))).status).toBe(401);
    expect(listMovements).not.toHaveBeenCalled();
    expect(createMovement).not.toHaveBeenCalled();
  });

  it("uses the authenticated user when creating a movement", async () => {
    getCurrentSession.mockResolvedValue({ user: { id: "u1" } });
    createMovement.mockResolvedValue({ ok: true, value: { id: "movement-1" } });
    const { POST } = await import("./movements-route");

    const response = await POST(
      request("https://valora.test/api/movimientos", { ...validInput, userId: "attacker" }),
    );
    expect(response.status).toBe(201);
    expect(createMovement).toHaveBeenCalledWith(
      "u1",
      expect.not.objectContaining({ userId: expect.anything() }),
    );
  });
});
