import { describe, expect, it } from "vitest";
import { EstadoActiva } from "../../src/dominio/EstadoActiva";
import { EstadoBloqueada } from "../../src/dominio/EstadoBloqueada";
import { EstadoPremioDisponible } from "../../src/dominio/EstadoPremioDisponible";
import { PremioNoDisponibleError, TarjetaBloqueadaError } from "../../src/dominio/errores";
import { SelloNormal } from "../../src/dominio/SelloNormal";
import { ReglaFija } from "./ayudas";

const normal = new SelloNormal();

describe("EstadoActiva", () => {
  it("sellar suma la cantidad de la regla y sigue Activa", () => {
    const r = new EstadoActiva().sellar(3, normal);
    expect(r.sellos).toBe(4);
    expect(r.estado.nombre).toBe("activa");
  });

  it("al llegar a 10 sellos pasa a PremioDisponible", () => {
    const r = new EstadoActiva().sellar(9, normal);
    expect(r.sellos).toBe(10);
    expect(r.estado.nombre).toBe("premio_disponible");
  });

  it("con doble sello pasa de 9 a 11 y conserva el sobrante", () => {
    const r = new EstadoActiva().sellar(9, new ReglaFija(2));
    expect(r.sellos).toBe(11);
    expect(r.estado.nombre).toBe("premio_disponible");
  });

  it("canjear lanza PremioNoDisponibleError", () => {
    expect(() => new EstadoActiva().canjear(5)).toThrow(PremioNoDisponibleError);
  });

  it("bloquear devuelve un estado Bloqueada", () => {
    expect(new EstadoActiva().bloquear().nombre).toBe("bloqueada");
  });

  it("desbloquear no cambia nada (ya está desbloqueada)", () => {
    const activa = new EstadoActiva();
    expect(activa.desbloquear()).toBe(activa);
  });
});

describe("EstadoPremioDisponible", () => {
  it("sellar suma y sigue PremioDisponible", () => {
    const r = new EstadoPremioDisponible().sellar(10, normal);
    expect(r.sellos).toBe(11);
    expect(r.estado.nombre).toBe("premio_disponible");
  });

  it("canjear con exactamente 10 descuenta 10 y vuelve a Activa", () => {
    const r = new EstadoPremioDisponible().canjear(10);
    expect(r.sellos).toBe(0);
    expect(r.estado.nombre).toBe("activa");
  });

  it("canjear con 12 deja 2 sellos y vuelve a Activa", () => {
    const r = new EstadoPremioDisponible().canjear(12);
    expect(r.sellos).toBe(2);
    expect(r.estado.nombre).toBe("activa");
  });

  it("canjear con 20 deja 10 y sigue PremioDisponible", () => {
    const r = new EstadoPremioDisponible().canjear(20);
    expect(r.sellos).toBe(10);
    expect(r.estado.nombre).toBe("premio_disponible");
  });

  it("bloquear devuelve un estado Bloqueada", () => {
    expect(new EstadoPremioDisponible().bloquear().nombre).toBe("bloqueada");
  });

  it("desbloquear no cambia nada (ya está desbloqueada)", () => {
    const premio = new EstadoPremioDisponible();
    expect(premio.desbloquear()).toBe(premio);
  });
});

describe("nombreAnterior (para guardar una tarjeta bloqueada)", () => {
  it("Activa y PremioDisponible no tienen estado anterior", () => {
    expect(new EstadoActiva().nombreAnterior).toBeNull();
    expect(new EstadoPremioDisponible().nombreAnterior).toBeNull();
  });

  it("Bloqueada devuelve el nombre del estado al que volverá", () => {
    expect(new EstadoActiva().bloquear().nombreAnterior).toBe("activa");
    expect(new EstadoPremioDisponible().bloquear().nombreAnterior).toBe("premio_disponible");
  });
});

describe("EstadoBloqueada", () => {
  it("sellar lanza TarjetaBloqueadaError", () => {
    const bloqueada = new EstadoActiva().bloquear();
    expect(() => bloqueada.sellar(3, normal)).toThrow(TarjetaBloqueadaError);
  });

  it("canjear lanza el mismo TarjetaBloqueadaError", () => {
    const bloqueada = new EstadoPremioDisponible().bloquear();
    expect(() => bloqueada.canjear(10)).toThrow(TarjetaBloqueadaError);
  });

  it("desbloquear devuelve el estado anterior (Activa)", () => {
    const anterior = new EstadoActiva();
    expect(new EstadoBloqueada(anterior).desbloquear()).toBe(anterior);
  });

  it("desbloquear devuelve el estado anterior (PremioDisponible)", () => {
    const anterior = new EstadoPremioDisponible();
    expect(new EstadoBloqueada(anterior).desbloquear()).toBe(anterior);
  });

  it("bloquear de nuevo no hace nada", () => {
    const bloqueada = new EstadoActiva().bloquear();
    expect(bloqueada.bloquear()).toBe(bloqueada);
  });
});
