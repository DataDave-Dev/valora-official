import { afterEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";

const getCurrentSession = vi.fn();
const saveAvatar = vi.fn();
const getAvatar = vi.fn();

vi.mock("../services/session", () => ({
  getCurrentSession: () => getCurrentSession(),
}));
vi.mock("../services/avatar", async () => {
  const actual = await vi.importActual<typeof import("../services/avatar")>(
    "../services/avatar",
  );
  return {
    AVATAR_URL: actual.AVATAR_URL,
    saveAvatar: (...args: unknown[]) => saveAvatar(...args),
    getAvatar: (...args: unknown[]) => getAvatar(...args),
  };
});

function postReq(form: FormData): NextRequest {
  return { formData: async () => form } as unknown as NextRequest;
}

function fileForm(file: File | null): FormData {
  const form = new FormData();
  if (file) form.append("file", file);
  return form;
}

const session = { user: { id: "u1", email: "ana@valora.app" } };

describe("POST /api/profile/avatar", () => {
  afterEach(() => vi.clearAllMocks());

  it("returns 401 without a session", async () => {
    getCurrentSession.mockResolvedValue(null);
    const { POST } = await import("./avatar-route");
    const res = await POST(postReq(fileForm(new File(["x"], "a.png", { type: "image/png" }))));
    expect(res.status).toBe(401);
    expect(saveAvatar).not.toHaveBeenCalled();
  });

  it("rejects a disallowed mime type", async () => {
    getCurrentSession.mockResolvedValue(session);
    const { POST } = await import("./avatar-route");
    const res = await POST(postReq(fileForm(new File(["x"], "a.gif", { type: "image/gif" }))));
    expect(res.status).toBe(422);
    expect(saveAvatar).not.toHaveBeenCalled();
  });

  it("rejects a file over 2 MB", async () => {
    getCurrentSession.mockResolvedValue(session);
    const big = new File([new Uint8Array(2 * 1024 * 1024 + 1)], "a.png", {
      type: "image/png",
    });
    const { POST } = await import("./avatar-route");
    const res = await POST(postReq(fileForm(big)));
    expect(res.status).toBe(422);
    expect(saveAvatar).not.toHaveBeenCalled();
  });

  it("rejects a missing file", async () => {
    getCurrentSession.mockResolvedValue(session);
    const { POST } = await import("./avatar-route");
    const res = await POST(postReq(fileForm(null)));
    expect(res.status).toBe(422);
  });

  it("saves a valid image and returns the avatar url", async () => {
    getCurrentSession.mockResolvedValue(session);
    saveAvatar.mockResolvedValue(undefined);
    const { POST } = await import("./avatar-route");
    const res = await POST(
      postReq(fileForm(new File(["hello"], "a.png", { type: "image/png" }))),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({ ok: true, image: "/api/profile/avatar" });
    const [userId, mime] = saveAvatar.mock.calls[0];
    expect(userId).toBe("u1");
    expect(mime).toBe("image/png");
  });
});

describe("GET /api/profile/avatar", () => {
  afterEach(() => vi.clearAllMocks());

  it("returns 401 without a session", async () => {
    getCurrentSession.mockResolvedValue(null);
    const { GET } = await import("./avatar-route");
    expect((await GET()).status).toBe(401);
  });

  it("returns 404 when there is no avatar", async () => {
    getCurrentSession.mockResolvedValue(session);
    getAvatar.mockResolvedValue(null);
    const { GET } = await import("./avatar-route");
    expect((await GET()).status).toBe(404);
  });

  it("serves the avatar bytes with its content type", async () => {
    getCurrentSession.mockResolvedValue(session);
    getAvatar.mockResolvedValue({ mime: "image/webp", bytes: Buffer.from([1, 2, 3]) });
    const { GET } = await import("./avatar-route");
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/webp");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const buf = Buffer.from(await res.arrayBuffer());
    expect(buf.equals(Buffer.from([1, 2, 3]))).toBe(true);
  });
});
