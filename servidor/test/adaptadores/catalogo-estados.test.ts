import { describe, expect, it } from "vitest";
import { reconstruirEstado } from "../../src/adaptadores/persistencia/supabase/catalogoDeEstados";
import { EstadoActiva } from "../../src/dominio/EstadoActiva";
import { EstadoPremioDisponible } from "../../src/dominio/EstadoPremioDisponible";

describe("reconstruirEstado (de lo guardado en la base a la clase)", () => {
  it.each(["activa", "premio_disponible"])("reconstruye %s", (nombre) => {
    expect(reconstruirEstado(nombre, null).nombre).toBe(nombre);
  });

  it.each(["activa", "premio_disponible"])("reconstruye bloqueada que vuelve a %s", (previo) => {
    const estado = reconstruirEstado("bloqueada", previo);
    expect([estado.nombre, estado.nombreAnterior]).toEqual(["bloqueada", previo]);
    expect(estado.desbloquear().nombre).toBe(previo);
  });

  it("ida y vuelta: lo que se guarda de un estado reconstruye el mismo estado", () => {
    for (const original of [
      new EstadoActiva(),
      new EstadoPremioDisponible(),
      new EstadoActiva().bloquear(),
      new EstadoPremioDisponible().bloquear(),
    ]) {
      const vuelto = reconstruirEstado(original.nombre, original.nombreAnterior);
      expect([vuelto.nombre, vuelto.nombreAnterior]).toEqual([original.nombre, original.nombreAnterior]);
    }
  });

  it("un nombre desconocido falla con un mensaje claro", () => {
    expect(() => reconstruirEstado("inventado", null)).toThrow(/Estado desconocido/);
  });

  it("bloqueada sin estado anterior (o anidada) falla en vez de inventar uno", () => {
    expect(() => reconstruirEstado("bloqueada", null)).toThrow(/Estado desconocido/);
    expect(() => reconstruirEstado("bloqueada", "bloqueada")).toThrow(/Estado desconocido/);
  });
});
