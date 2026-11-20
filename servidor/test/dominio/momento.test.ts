import { describe, expect, it } from "vitest";
import { aMomentoLocal } from "../../src/dominio/MomentoLocal";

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
