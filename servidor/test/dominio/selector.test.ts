import { describe, expect, it } from "vitest";
import { DobleSello } from "../../src/dominio/DobleSello";
import { SelectorDeRegla } from "../../src/dominio/SelectorDeRegla";
import { SelloCumpleanos } from "../../src/dominio/SelloCumpleanos";
import { SelloNormal } from "../../src/dominio/SelloNormal";
import { contexto, ReglaFija } from "./ayudas";

const MARTES = "2026-11-24T15:00:00Z";
const MIERCOLES = "2026-11-25T15:00:00Z";
const MARTES_DIA_SEMANA = 2;

describe("reglas concretas", () => {
  it("SelloNormal aplica siempre y suma 1", () => {
    const r = new SelloNormal();
    expect(r.aplicaA(contexto(MIERCOLES))).toBe(true);
    expect(r.cantidad()).toBe(1);
  });

  it("DobleSello aplica solo el día configurado y suma 2", () => {
    const r = new DobleSello(MARTES_DIA_SEMANA);
    expect(r.aplicaA(contexto(MARTES))).toBe(true);
    expect(r.aplicaA(contexto(MIERCOLES))).toBe(false);
    expect(r.cantidad()).toBe(2);
  });

  it("SelloCumpleanos aplica solo si es el cumpleaños y suma 3", () => {
    const r = new SelloCumpleanos();
    expect(r.aplicaA(contexto(MIERCOLES, true))).toBe(true);
    expect(r.aplicaA(contexto(MIERCOLES, false))).toBe(false);
    expect(r.cantidad()).toBe(3);
  });
});

describe("SelectorDeRegla", () => {
  const normal = new SelloNormal();
  const doble = new DobleSello(MARTES_DIA_SEMANA);
  const cumple = new SelloCumpleanos();
  const selector = new SelectorDeRegla(normal, [doble, cumple]);

  it("sin promoción vigente elige la regla por defecto", () => {
    expect(selector.elegir(contexto(MIERCOLES))).toBe(normal);
  });

  it("el martes elige doble sello", () => {
    expect(selector.elegir(contexto(MARTES))).toBe(doble);
  });

  it("en cumpleaños elige la de cumpleaños", () => {
    expect(selector.elegir(contexto(MIERCOLES, true))).toBe(cumple);
  });

  it("martes y cumpleaños a la vez: gana una sola, la que da más sellos", () => {
    expect(selector.elegir(contexto(MARTES, true))).toBe(cumple);
  });

  it("en empate gana la primera de la lista (la por defecto)", () => {
    const a = new ReglaFija(1);
    const b = new ReglaFija(1);
    expect(new SelectorDeRegla(a, [b]).elegir(contexto(MIERCOLES))).toBe(a);
  });

  it("OCP: una regla nueva entra sin modificar ninguna clase existente", () => {
    const triple = new ReglaFija(5, true);
    expect(new SelectorDeRegla(normal, [doble, triple]).elegir(contexto(MARTES))).toBe(triple);
  });
});
