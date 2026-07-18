import { describe, expect, it } from "vitest";
import { resolveDestination } from "./session";

describe("resolveDestination", () => {
  it("sends first access users without preferences to registro", () => {
    expect(
      resolveDestination({
        firstAccess: true,
        preferencesCompleted: false,
        preferencesSkipped: false,
        wizardReentryFlag: true,
      }),
    ).toBe("/registro");
  });

  it("keeps wizard reentry active until onboarding is closed", () => {
    expect(
      resolveDestination({
        firstAccess: true,
        preferencesCompleted: true,
        preferencesSkipped: false,
        wizardReentryFlag: true,
      }),
    ).toBe("/wizard");

    expect(
      resolveDestination({
        firstAccess: false,
        preferencesCompleted: true,
        preferencesSkipped: false,
        wizardReentryFlag: true,
      }),
    ).toBe("/wizard");
  });

  it("stops automatic reentry after complete or definitive skip", () => {
    expect(
      resolveDestination({
        firstAccess: false,
        preferencesCompleted: true,
        preferencesSkipped: false,
        wizardReentryFlag: false,
      }),
    ).toBe("/dashboard");
  });
});
