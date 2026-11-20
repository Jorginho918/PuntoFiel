import { describe, expect, it } from "vitest";
import { ReglaSellos } from "../../src/dominio/ReglaSellos";
import { SelloNormal } from "../../src/dominio/SelloNormal";

describe("SelloNormal", () => {
  it("suma 1 sello", () => {
    expect(new SelloNormal().cantidad()).toBe(1);
  });

  it("es una ReglaSellos (se puede usar donde se espera la clase padre)", () => {
    const regla: ReglaSellos = new SelloNormal();
    expect(regla.cantidad()).toBe(1);
  });
});
