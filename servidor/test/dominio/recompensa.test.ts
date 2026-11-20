import { describe, expect, it } from "vitest";
import { DescuentoPorcentaje } from "../../src/dominio/DescuentoPorcentaje";
import { ProductoGratis } from "../../src/dominio/ProductoGratis";
import type { Recompensa } from "../../src/dominio/Recompensa";

describe("Recompensa (Liskov: se usa cualquiera igual)", () => {
  const recompensas: [string, Recompensa, string][] = [
    ["ProductoGratis", new ProductoGratis("Café"), "Café gratis"],
    ["DescuentoPorcentaje", new DescuentoPorcentaje(20), "20% de descuento"],
  ];

  it.each(recompensas)("%s describe el premio", (_nombre, recompensa, esperado) => {
    expect(recompensa.descripcion()).toBe(esperado);
  });
});
