import { describe, expect, it } from "vitest";
import { aMomentoLocal, inicioDelDia } from "../../src/dominio/MomentoLocal";

describe("inicioDelDia (la medianoche de Colombia, expresada en UTC)", () => {
  it.each([
    ["2026-11-25T15:00:00Z", "2026-11-25T05:00:00.000Z"],
    ["2026-11-26T04:59:59Z", "2026-11-25T05:00:00.000Z"], // miércoles 23:59 en Colombia
    ["2026-11-26T05:00:00Z", "2026-11-26T05:00:00.000Z"], // jueves 00:00 exacto en Colombia
    ["2026-11-24T01:30:00Z", "2026-11-23T05:00:00.000Z"], // lunes 20:30 en Colombia
  ])("%s -> %s", (entrada, esperado) => {
    expect(inicioDelDia(new Date(entrada)).toISOString()).toBe(esperado);
  });
});

describe("aMomentoLocal (hora de Colombia, UTC-5)", () => {
  it("martes 10:00 en Colombia son las 15:00 UTC", () => {
    const m = aMomentoLocal(new Date("2026-11-24T15:00:00Z"));
    expect(m).toEqual({ anio: 2026, mes: 11, dia: 24, diaSemana: 2, hora: 10, minuto: 0 });
  });

  it("01:30 UTC del martes todavía es lunes 20:30 en Colombia", () => {
    const m = aMomentoLocal(new Date("2026-11-24T01:30:00Z"));
    expect(m).toEqual({ anio: 2026, mes: 11, dia: 23, diaSemana: 1, hora: 20, minuto: 30 });
  });
});
