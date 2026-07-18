import { describe, expect, it } from "vitest";
import { firstName } from "../utils";

describe("firstName", () => {
  it("devuelve la primera palabra cuando hay varias separadas por espacio", () => {
    expect(firstName("Juan Perez Lopez")).toBe("Juan");
    expect(firstName("Maria Garcia")).toBe("Maria");
  });

  it("devuelve el nombre completo cuando hay una sola palabra", () => {
    expect(firstName("David")).toBe("David");
  });

  it("ignora espacios al inicio y al final", () => {
    expect(firstName("  Ana Maria  ")).toBe("Ana");
  });

  it("colapsa multiples espacios intermedios", () => {
    expect(firstName("Ana   Maria   Lopez")).toBe("Ana");
  });

  it("devuelve string vacio para entradas vacias o nulas", () => {
    expect(firstName("")).toBe("");
    expect(firstName(null)).toBe("");
    expect(firstName(undefined)).toBe("");
    expect(firstName("   ")).toBe("");
  });

  it("preserva mayusculas y minusculas del input", () => {
    expect(firstName("juan PEREZ")).toBe("juan");
    expect(firstName("MARIA garcia")).toBe("MARIA");
  });
});
