import { describe, expect, it } from "vitest";
import {
  FueraDeHorarioError,
  LimiteDiarioError,
  SelloDemasiadoProntoError,
} from "../../src/dominio/errores";
import { MovimientoSello } from "../../src/dominio/MovimientoSello";
import { PoliticaAntitrampa } from "../../src/dominio/PoliticaAntitrampa";

const politica = new PoliticaAntitrampa({
  minutosEntreSellos: 10,
  maxSellosPorDia: 3,
  horaApertura: 8,
  horaCierre: 20,
});

// Miércoles 25 nov 2026: 10:00 en Colombia = 15:00 UTC
const base = new Date("2026-11-25T15:00:00Z");
const enMinutos = (min: number) => new Date(base.getTime() + min * 60_000);
const mov = (fecha: Date) => new MovimientoSello("m", "t1", 1, fecha, "qr");

describe("PoliticaAntitrampa", () => {
  it("permite el primer sello del día dentro del horario", () => {
    expect(() => politica.verificar([], base)).not.toThrow();
  });

  it("rechaza antes de la hora de apertura (07:59)", () => {
    const antes = new Date("2026-11-25T12:59:00Z");
    expect(() => politica.verificar([], antes)).toThrow(FueraDeHorarioError);
  });

  it("acepta justo a la apertura (08:00)", () => {
    const apertura = new Date("2026-11-25T13:00:00Z");
    expect(() => politica.verificar([], apertura)).not.toThrow();
  });

  it("rechaza a la hora de cierre (20:00)", () => {
    const cierre = new Date("2026-11-26T01:00:00Z");
    expect(() => politica.verificar([], cierre)).toThrow(FueraDeHorarioError);
  });

  it("rechaza un segundo sello a los 5 minutos", () => {
    expect(() => politica.verificar([mov(base)], enMinutos(5))).toThrow(SelloDemasiadoProntoError);
  });

  it("acepta un segundo sello a los 10 minutos exactos", () => {
    expect(() => politica.verificar([mov(base)], enMinutos(10))).not.toThrow();
  });

  it("rechaza el cuarto sello del día", () => {
    const historial = [mov(base), mov(enMinutos(20)), mov(enMinutos(40))];
    expect(() => politica.verificar(historial, enMinutos(60))).toThrow(LimiteDiarioError);
  });

  it("los sellos de otro día no cuentan para el límite diario ni el intervalo", () => {
    const ayer = [
      new Date("2026-11-24T15:00:00Z"),
      new Date("2026-11-24T16:00:00Z"),
      new Date("2026-11-24T17:00:00Z"),
    ].map(mov);
    expect(() => politica.verificar(ayer, base)).not.toThrow();
  });

  it("el día se cuenta en hora de Colombia, no en UTC", () => {
    // 19:30 y 19:50 en Colombia (00:30 y 00:50 UTC del día siguiente) son del mismo día local
    const a = new Date("2026-11-26T00:30:00Z");
    const b = new Date("2026-11-26T00:50:00Z");
    const c = new Date("2026-11-26T00:10:00Z");
    const historial = [mov(c), mov(a), mov(new Date("2026-11-25T23:50:00Z"))];
    expect(() => politica.verificar(historial, b)).toThrow(LimiteDiarioError);
  });
});
