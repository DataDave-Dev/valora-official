import { describe, it, expect } from "vitest";
import {
  validateProfileInput,
  PROFILE_NAME_MAX,
} from "./profile-validation";

function errorFields(raw: unknown): string[] {
  const r = validateProfileInput(raw);
  return r.ok ? [] : r.errors.map((e) => e.field);
}

describe("validateProfileInput", () => {
  const valid = {
    firstName: "Maria",
    lastName: "Fernandez",
    baseCountry: "MX",
    baseCurrency: "MXN",
  };

  it("accepts valid input and normalizes country/currency", () => {
    const r = validateProfileInput({
      ...valid,
      baseCountry: "mx",
      baseCurrency: "mxn",
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.baseCountry).toBe("MX");
      expect(r.value.baseCurrency).toBe("MXN");
      expect(r.value.firstName).toBe("Maria");
    }
  });

  it("trims names and drops email/name/image from output", () => {
    const r = validateProfileInput({
      ...valid,
      firstName: "  Ana  ",
      email: "hacker@evil.test",
      name: "override",
      image: "/api/profile/avatar",
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.firstName).toBe("Ana");
      expect(r.value).not.toHaveProperty("email");
      expect(r.value).not.toHaveProperty("name");
      expect(r.value).not.toHaveProperty("image");
    }
  });

  it("rejects empty first and last name", () => {
    expect(errorFields({ ...valid, firstName: "", lastName: "  " })).toEqual([
      "firstName",
      "lastName",
    ]);
  });

  it("rejects names over the length limit", () => {
    const long = "x".repeat(PROFILE_NAME_MAX + 1);
    expect(errorFields({ ...valid, firstName: long })).toContain("firstName");
  });

  it("rejects an invalid ISO currency", () => {
    expect(errorFields({ ...valid, baseCurrency: "PESOS" })).toContain(
      "baseCurrency",
    );
  });

  it("rejects an unknown country", () => {
    expect(errorFields({ ...valid, baseCountry: "ZZ" })).toContain("baseCountry");
  });

  it("allows null country and currency", () => {
    const r = validateProfileInput({
      ...valid,
      baseCountry: null,
      baseCurrency: null,
    });
    expect(r.ok).toBe(true);
  });
});
