import { afterEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";

const getCurrentSession = vi.fn();
const getBudgetForMonth = vi.fn();
const listBudgetableCategories = vi.fn();
const getPreviousMonthLimits = vi.fn();
const upsertBudgetLimit = vi.fn();
const removeBudgetLimit = vi.fn();
const copyBudgetFromPreviousMonth = vi.fn();

vi.mock("@/lib/auth/services/session", () => ({
  getCurrentSession: () => getCurrentSession(),
}));
vi.mock("../services/budgets", () => ({
  getBudgetForMonth: (...args: unknown[]) => getBudgetForMonth(...args),
  listBudgetableCategories: (...args: unknown[]) => listBudgetableCategories(...args),
  getPreviousMonthLimits: (...args: unknown[]) => getPreviousMonthLimits(...args),
  upsertBudgetLimit: (...args: unknown[]) => upsertBudgetLimit(...args),
  removeBudgetLimit: (...args: unknown[]) => removeBudgetLimit(...args),
  copyBudgetFromPreviousMonth: (...args: unknown[]) => copyBudgetFromPreviousMonth(...args),
}));

function request(url: string, body?: unknown): NextRequest {
  return { url, json: async () => body } as unknown as NextRequest;
}

const BASE = "https://valora.test/api/presupuestos";
const SESSION = { user: { id: "user-1" } };

describe("/api/presupuestos", () => {
  afterEach(() => vi.clearAllMocks());

  it("requires a session on every endpoint", async () => {
    getCurrentSession.mockResolvedValue(null);
    const { GET, POST } = await import("./budgets-route");
    const { DELETE } = await import("./budget-limit-route");
    const { POST: COPY } = await import("./budget-copy-route");

    expect((await GET(request(BASE))).status).toBe(401);
    expect((await POST(request(BASE, { categoryId: "c1", amount: 10 }))).status).toBe(401);
    expect(
      (await DELETE(request(`${BASE}/topes/c1`), { params: Promise.resolve({ categoryId: "c1" }) }))
        .status,
    ).toBe(401);
    expect((await COPY(request(`${BASE}/copiar`, { categoryIds: ["c1"] }))).status).toBe(401);

    expect(getBudgetForMonth).not.toHaveBeenCalled();
    expect(upsertBudgetLimit).not.toHaveBeenCalled();
    expect(removeBudgetLimit).not.toHaveBeenCalled();
    expect(copyBudgetFromPreviousMonth).not.toHaveBeenCalled();
  });

  it("rejects a malformed period instead of silently using the current month", async () => {
    getCurrentSession.mockResolvedValue(SESSION);
    const { GET } = await import("./budgets-route");

    const res = await GET(request(`${BASE}?periodo=2026-13`));
    expect(res.status).toBe(400);
    expect(getBudgetForMonth).not.toHaveBeenCalled();
  });

  it("resolves the budget for the requested month", async () => {
    getCurrentSession.mockResolvedValue(SESSION);
    getBudgetForMonth.mockResolvedValue({ id: "b1", limits: [] });
    listBudgetableCategories.mockResolvedValue([]);
    const { GET } = await import("./budgets-route");

    const res = await GET(request(`${BASE}?periodo=2025-11`));
    expect(res.status).toBe(200);

    const [userId, month] = getBudgetForMonth.mock.calls[0] as [string, { key: string }];
    expect(userId).toBe("user-1");
    expect(month.key).toBe("2025-11");
  });

  it("looks up the previous month only when the requested month is empty", async () => {
    getCurrentSession.mockResolvedValue(SESSION);
    listBudgetableCategories.mockResolvedValue([]);
    getPreviousMonthLimits.mockResolvedValue(null);
    const { GET } = await import("./budgets-route");

    getBudgetForMonth.mockResolvedValue({ id: "b1", limits: [] });
    await GET(request(BASE));
    expect(getPreviousMonthLimits).not.toHaveBeenCalled();

    getBudgetForMonth.mockResolvedValue(null);
    await GET(request(BASE));
    expect(getPreviousMonthLimits).toHaveBeenCalledTimes(1);
  });

  it("ignores a userId sent by the client and uses the session's", async () => {
    getCurrentSession.mockResolvedValue(SESSION);
    upsertBudgetLimit.mockResolvedValue({ ok: true, value: { id: "b1" } });
    const { POST } = await import("./budgets-route");

    await POST(request(BASE, { userId: "someone-else", categoryId: "cat-1", amount: 500 }));

    const [userId, , input] = upsertBudgetLimit.mock.calls[0] as [string, unknown, unknown];
    expect(userId).toBe("user-1");
    // El input validado solo lleva los campos del contrato: `userId` nunca llega al servicio.
    expect(input).toEqual({ categoryId: "cat-1", amount: 500 });
  });

  it("returns field-level errors for an invalid limit", async () => {
    getCurrentSession.mockResolvedValue(SESSION);
    const { POST } = await import("./budgets-route");

    const res = await POST(request(BASE, { categoryId: "cat-1", amount: 0 }));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { fields: { field: string }[] } };
    expect(body.error.fields.map((f) => f.field)).toContain("amount");
    expect(upsertBudgetLimit).not.toHaveBeenCalled();
  });

  it("maps a not_found failure to 404 and a conflict to 409", async () => {
    getCurrentSession.mockResolvedValue(SESSION);
    const { POST } = await import("./budgets-route");
    const { POST: COPY } = await import("./budget-copy-route");

    upsertBudgetLimit.mockResolvedValue({
      ok: false,
      error: { kind: "not_found", message: "No encontramos el presupuesto." },
    });
    expect((await POST(request(BASE, { categoryId: "c1", amount: 10 }))).status).toBe(404);

    copyBudgetFromPreviousMonth.mockResolvedValue({
      ok: false,
      error: { kind: "conflict", message: "Este mes ya tiene un presupuesto." },
    });
    expect(
      (await COPY(request(`${BASE}/copiar`, { categoryIds: ["c1"] }))).status,
    ).toBe(409);
  });

  it("refuses to copy without confirmed categories", async () => {
    getCurrentSession.mockResolvedValue(SESSION);
    const { POST: COPY } = await import("./budget-copy-route");

    for (const body of [{}, { categoryIds: [] }, { categoryIds: "todas" }]) {
      const res = await COPY(request(`${BASE}/copiar`, body));
      expect(res.status).toBe(400);
    }
    expect(copyBudgetFromPreviousMonth).not.toHaveBeenCalled();
  });

  it("deletes a limit scoped to the session's user and the requested month", async () => {
    getCurrentSession.mockResolvedValue(SESSION);
    removeBudgetLimit.mockResolvedValue({ ok: true, value: { id: "b1", limits: [] } });
    const { DELETE } = await import("./budget-limit-route");

    const res = await DELETE(request(`${BASE}/topes/cat-1?periodo=2026-03`), {
      params: Promise.resolve({ categoryId: "cat-1" }),
    });

    expect(res.status).toBe(200);
    const [userId, month, categoryId] = removeBudgetLimit.mock.calls[0] as [
      string,
      { key: string },
      string,
    ];
    expect(userId).toBe("user-1");
    expect(month.key).toBe("2026-03");
    expect(categoryId).toBe("cat-1");
  });
});
