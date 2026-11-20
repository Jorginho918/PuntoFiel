import { describe, expect, it } from "vitest";
import { PremioNoDisponibleError, TarjetaBloqueadaError } from "../../src/dominio/errores";
import { SelloNormal } from "../../src/dominio/SelloNormal";
import { Tarjeta } from "../../src/dominio/Tarjeta";
import { ReglaFija } from "./ayudas";

const normal = new SelloNormal();

function tarjetaConSellos(n: number): Tarjeta {
  const t = Tarjeta.nueva("t1", "c1", "token-1");
  for (let i = 0; i < n; i++) t.sellar(normal);
  return t;
}

describe("Tarjeta nueva", () => {
  it("nace con 0 sellos, estado Activa y sus identificadores", () => {
    const t = Tarjeta.nueva("t1", "c1", "token-1");
    expect(t.sellos).toBe(0);
    expect(t.estado.nombre).toBe("activa");
    expect([t.id, t.clienteId, t.token]).toEqual(["t1", "c1", "token-1"]);
  });
});

describe("Tarjeta.sellar(regla)", () => {
  it("suma la cantidad que dice la regla recibida", () => {
    const t = Tarjeta.nueva("t1", "c1", "tk");
    t.sellar(new ReglaFija(3));
    expect(t.sellos).toBe(3);
  });

  it("al llegar a 10 sellos pasa sola a PremioDisponible", () => {
    const t = tarjetaConSellos(10);
    expect(t.sellos).toBe(10);
    expect(t.estado.nombre).toBe("premio_disponible");
  });

  it("de 9 a 11 con doble sello conserva el sobrante", () => {
    const t = tarjetaConSellos(9);
    t.sellar(new ReglaFija(2));
    expect(t.sellos).toBe(11);
    expect(t.estado.nombre).toBe("premio_disponible");
  });
});

describe("Tarjeta.canjear()", () => {
  it("con premio disponible descuenta 10 y vuelve a Activa", () => {
    const t = tarjetaConSellos(10);
    t.canjear();
    expect(t.sellos).toBe(0);
    expect(t.estado.nombre).toBe("activa");
  });

  it("con 12 sellos deja 2 y vuelve a Activa", () => {
    const t = tarjetaConSellos(10);
    t.sellar(new ReglaFija(2));
    t.canjear();
    expect(t.sellos).toBe(2);
    expect(t.estado.nombre).toBe("activa");
  });

  it("con 20 sellos deja 10 y sigue en PremioDisponible", () => {
    const t = tarjetaConSellos(10);
    t.sellar(new ReglaFija(10));
    t.canjear();
    expect(t.sellos).toBe(10);
    expect(t.estado.nombre).toBe("premio_disponible");
  });

  it("sin premio lanza PremioNoDisponibleError y no cambia nada", () => {
    const t = tarjetaConSellos(5);
    expect(() => t.canjear()).toThrow(PremioNoDisponibleError);
    expect(t.sellos).toBe(5);
    expect(t.estado.nombre).toBe("activa");
  });
});

describe("Tarjeta bloqueada", () => {
  it("sellar lanza TarjetaBloqueadaError y no cambia los sellos", () => {
    const t = tarjetaConSellos(3);
    t.bloquear();
    expect(t.estado.nombre).toBe("bloqueada");
    expect(() => t.sellar(normal)).toThrow(TarjetaBloqueadaError);
    expect(t.sellos).toBe(3);
  });

  it("canjear lanza TarjetaBloqueadaError aunque tenga premio", () => {
    const t = tarjetaConSellos(10);
    t.bloquear();
    expect(() => t.canjear()).toThrow(TarjetaBloqueadaError);
    expect(t.sellos).toBe(10);
  });

  it("desbloquear devuelve a Activa si estaba Activa", () => {
    const t = tarjetaConSellos(4);
    t.bloquear();
    t.desbloquear();
    expect(t.estado.nombre).toBe("activa");
    expect(t.sellos).toBe(4);
  });

  it("desbloquear devuelve a PremioDisponible si tenía premio", () => {
    const t = tarjetaConSellos(10);
    t.bloquear();
    t.desbloquear();
    expect(t.estado.nombre).toBe("premio_disponible");
    expect(() => t.canjear()).not.toThrow();
  });
});
