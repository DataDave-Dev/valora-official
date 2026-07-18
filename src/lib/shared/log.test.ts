import { describe, it, expect, vi, afterEach } from "vitest";
import { logEvent, logError } from "./log";

function captureLog(fn: () => void): Record<string, unknown> {
  const spy = vi.spyOn(console, "log").mockImplementation(() => {});
  fn();
  const raw = spy.mock.calls[0]?.[0] as string;
  return JSON.parse(raw);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("logEvent", () => {
  it("redacts sensitive keys regardless of casing", () => {
    const payload = captureLog(() =>
      logEvent("auth.login", {
        sessionToken: "abc123",
        sessiontoken: "def456",
        apiKey: "sk-live-secret",
        Password: "hunter2",
        userId: "u_1",
      }),
    );

    expect(payload.sessionToken).toBe("[REDACTED]");
    expect(payload.sessiontoken).toBe("[REDACTED]");
    expect(payload.apiKey).toBe("[REDACTED]");
    expect(payload.Password).toBe("[REDACTED]");
    expect(payload.userId).toBe("u_1");
  });

  it("redacts inside nested objects and arrays", () => {
    const payload = captureLog(() =>
      logEvent("auth.refresh", {
        request: { headers: { cookie: "sid=1", host: "valora.app" } },
        attempts: [{ token: "t1" }, { token: "t2" }],
      }),
    );

    const request = payload.request as { headers: Record<string, unknown> };
    expect(request.headers.cookie).toBe("[REDACTED]");
    expect(request.headers.host).toBe("valora.app");

    const attempts = payload.attempts as Array<Record<string, unknown>>;
    expect(attempts.map((a) => a.token)).toEqual(["[REDACTED]", "[REDACTED]"]);
  });

  it("preserves null and undefined without descending into them", () => {
    const payload = captureLog(() =>
      logEvent("auth.logout", { userId: null, reason: undefined }),
    );

    expect(payload.userId).toBeNull();
    expect("reason" in payload).toBe(false);
  });
});

describe("logError", () => {
  it("emits the error message and redacts the context", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    logError("auth.login_failed", new Error("boom"), { secret: "s3cr3t" });
    const payload = JSON.parse(spy.mock.calls[0]?.[0] as string);

    expect(payload.level).toBe("error");
    expect(payload.message).toBe("boom");
    expect(payload.secret).toBe("[REDACTED]");
  });

  it("stringifies non-Error throwables", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    logError("auth.login_failed", "plain string");
    const payload = JSON.parse(spy.mock.calls[0]?.[0] as string);

    expect(payload.message).toBe("plain string");
    expect(payload.stack).toBeUndefined();
  });
});
