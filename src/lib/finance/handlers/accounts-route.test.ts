import { afterEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";

const getCurrentSession = vi.fn();
const createAccount = vi.fn();
const listAccounts = vi.fn();

vi.mock("@/lib/auth/services/session", () => ({
  getCurrentSession: () => getCurrentSession(),
}));
vi.mock("../services/accounts", () => ({
  createAccount: (userId: string, input: unknown) => createAccount(userId, input),
  listAccounts: (userId: string, status: unknown) => listAccounts(userId, status),
}));

function request(url: string, body?: unknown): NextRequest {
  return {
    url,
    json: async () => body,
  } as unknown as NextRequest;
}

const validBody = {
  type: "debit",
  name: "Nomina",
  institution: "BBVA",
  currency: "MXN",
  alias: null,
  lastFourDigits: "1234",
  notes: null,
  currentBalance: 100,
  initialBalance: 50,
};

describe("/api/cuentas", () => {
  afterEach(() => vi.clearAllMocks());

  it("requires a session before reading or creating accounts", async () => {
    getCurrentSession.mockResolvedValue(null);
    const { GET, POST } = await import("./accounts-route");

    expect((await GET(request("https://valora.test/api/cuentas"))).status).toBe(401);
    expect((await POST(request("https://valora.test/api/cuentas", validBody))).status).toBe(401);
    expect(listAccounts).not.toHaveBeenCalled();
    expect(createAccount).not.toHaveBeenCalled();
  });

  it("uses the authenticated user and ignores client userId", async () => {
    getCurrentSession.mockResolvedValue({ user: { id: "u1" } });
    createAccount.mockResolvedValue({ ok: true, value: { id: "account-1" } });
    const { POST } = await import("./accounts-route");

    const response = await POST(
      request("https://valora.test/api/cuentas", { ...validBody, userId: "attacker" }),
    );
    expect(response.status).toBe(201);
    expect(createAccount).toHaveBeenCalledWith(
      "u1",
      expect.not.objectContaining({ userId: expect.anything() }),
    );
  });
});
