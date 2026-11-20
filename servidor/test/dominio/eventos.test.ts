import { describe, expect, it } from "vitest";
import {
  EventoDeDominio,
  EventoDeTarjeta,
  PremioCanjeado,
  PremioDisponible,
  SelloAgregado,
  TarjetaBloqueada,
} from "../../src/dominio/eventos";

const F = new Date("2026-11-25T15:00:00Z");

describe("eventos de tarjeta", () => {
  const eventos: [string, EventoDeTarjeta][] = [
    ["SelloAgregado", new SelloAgregado("t1", "c1", 1, 1, F)],
    ["PremioDisponible", new PremioDisponible("t1", "c1", F)],
    ["PremioCanjeado", new PremioCanjeado("t1", "c1", "Café gratis", 0, F)],
    ["TarjetaBloqueada", new TarjetaBloqueada("t1", "c1", F)],
  ];

  it.each(eventos)("%s es un EventoDeTarjeta con tarjeta, cliente y fecha", (_n, e) => {
    expect(e).toBeInstanceOf(EventoDeTarjeta);
    expect(e).toBeInstanceOf(EventoDeDominio);
    expect([e.tarjetaId, e.clienteId, e.ocurridoEn]).toEqual(["t1", "c1", F]);
  });
});
