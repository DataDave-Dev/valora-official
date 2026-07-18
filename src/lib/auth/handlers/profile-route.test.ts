import { afterEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";

const getCurrentSession = vi.fn();
const updateUserProfile = vi.fn();

vi.mock("../services/session", () => ({
  getCurrentSession: () => getCurrentSession(),
}));
vi.mock("../services/profile", () => ({
  updateUserProfile: (userId: string, input: unknown) =>
    updateUserProfile(userId, input),
}));

function req(body: unknown): NextRequest {
  return { json: async () => body } as unknown as NextRequest;
}

const session = { user: { id: "u1", email: "ana@valora.app" } };
const validBody = {
  firstName: "Maria",
  lastName: "Fernandez",
  image: null,
  baseCountry: "MX",
  baseCurrency: "MXN",
};

describe("PATCH /api/profile", () => {
  afterEach(() => vi.clearAllMocks());

  it("returns 401 without a session", async () => {
    getCurrentSession.mockResolvedValue(null);
    const { PATCH } = await import("./profile-route");
    const res = await PATCH(req(validBody));
    expect(res.status).toBe(401);
    expect(updateUserProfile).not.toHaveBeenCalled();
  });

  it("saves using the session user and ignores a client userId", async () => {
    getCurrentSession.mockResolvedValue(session);
    updateUserProfile.mockResolvedValue({ ...validBody, name: "Maria Fernandez", email: "ana@valora.app" });
    const { PATCH } = await import("./profile-route");
    const res = await PATCH(req({ ...validBody, userId: "attacker" }));
    expect(res.status).toBe(200);
    const [userId, input] = updateUserProfile.mock.calls[0];
    expect(userId).toBe("u1");
    expect(input).not.toHaveProperty("userId");
  });

  it("rejects invalid input with 422 and does not persist", async () => {
    getCurrentSession.mockResolvedValue(session);
    const { PATCH } = await import("./profile-route");
    const res = await PATCH(req({ ...validBody, firstName: "" }));
    expect(res.status).toBe(422);
    const json = await res.json();
    expect(json.error.fields.some((f: { field: string }) => f.field === "firstName")).toBe(true);
    expect(updateUserProfile).not.toHaveBeenCalled();
  });
});
