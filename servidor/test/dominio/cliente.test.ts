import { describe, expect, it } from "vitest";
import { Canje } from "../../src/dominio/Canje";
import { Cliente } from "../../src/dominio/Cliente";
import { DatosClienteInvalidosError } from "../../src/dominio/errores";
import { MovimientoSello } from "../../src/dominio/MovimientoSello";
import { aMomentoLocal } from "../../src/dominio/MomentoLocal";

const AUTORIZACION = new Date("2026-11-19T15:00:00Z");

describe("Cliente", () => {
  it("se crea con sus datos", () => {
    const c = new Cliente("c1", "Ana", "3001234567", AUTORIZACION);
    expect([c.id, c.nombre, c.telefono]).toEqual(["c1", "Ana", "3001234567"]);
    expect(c.fechaAutorizacion).toBe(AUTORIZACION);
  });

  it("rechaza nombre vacío", () => {
    expect(() => new Cliente("c1", "  ", "300", AUTORIZACION)).toThrow(DatosClienteInvalidosError);
  });

  it("rechaza teléfono vacío", () => {
    expect(() => new Cliente("c1", "Ana", "", AUTORIZACION)).toThrow(DatosClienteInvalidosError);
  });

  it("rechaza una fecha de nacimiento con formato inválido", () => {
    expect(() => new Cliente("c1", "Ana", "300", AUTORIZACION, "25/11/1990")).toThrow(
      DatosClienteInvalidosError,
    );
  });

  it("esCumpleanos es true el mismo mes y día (sin importar el año)", () => {
    const c = new Cliente("c1", "Ana", "300", AUTORIZACION, "1990-11-25");
    expect(c.esCumpleanos(aMomentoLocal(new Date("2026-11-25T15:00:00Z")))).toBe(true);
    expect(c.esCumpleanos(aMomentoLocal(new Date("2026-11-26T15:00:00Z")))).toBe(false);
  });

  it("sin fecha de nacimiento nunca es cumpleaños", () => {
    const c = new Cliente("c1", "Ana", "300", AUTORIZACION);
    expect(c.esCumpleanos(aMomentoLocal(new Date("2026-11-25T15:00:00Z")))).toBe(false);
  });
});

describe("MovimientoSello y Canje (registros del historial)", () => {
  it("guardan sus datos", () => {
    const f = new Date("2026-11-25T15:00:00Z");
    const m = new MovimientoSello("m1", "t1", 2, f, "qr_dinamico");
    const k = new Canje("k1", "t1", "Café gratis", f);
    expect([m.tarjetaId, m.cantidad, m.origen]).toEqual(["t1", 2, "qr_dinamico"]);
    expect([k.tarjetaId, k.recompensa]).toEqual(["t1", "Café gratis"]);
  });
});
