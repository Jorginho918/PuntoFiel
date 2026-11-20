import { describe, expect, it } from "vitest";
import { FabricaAppleWallet } from "../../src/adaptadores/tarjetas/FabricaAppleWallet";
import { FabricaPWA } from "../../src/adaptadores/tarjetas/FabricaPWA";
import { TarjetaAppleWallet } from "../../src/adaptadores/tarjetas/TarjetaAppleWallet";
import { TarjetaPWA } from "../../src/adaptadores/tarjetas/TarjetaPWA";
import { Cliente } from "../../src/dominio/Cliente";
import { Tarjeta } from "../../src/dominio/Tarjeta";
import type { TarjetaDigital } from "../../src/puertos/salida/TarjetaDigital";
import { ANDROID, IPHONE } from "./dispositivos";

const tarjeta = Tarjeta.nueva("t1", "c1", "tok-1");
const cliente = new Cliente("c1", "Ana", "300", new Date("2026-11-25T15:00:00Z"));
const URL_BASE = "https://puntofiel.test";

describe("Fábricas de tarjeta digital (Factory Method)", () => {
  it("FabricaPWA atiende cualquier dispositivo y crea una TarjetaPWA", () => {
    const f = new FabricaPWA(URL_BASE);
    expect([f.atiende(ANDROID), f.atiende(IPHONE), f.atiende("")]).toEqual([true, true, true]);
    expect(f.crearTarjetaDigital()).toBeInstanceOf(TarjetaPWA);
  });

  it("FabricaAppleWallet atiende iPhone y iPad, pero no Android", () => {
    const f = new FabricaAppleWallet(URL_BASE);
    expect(f.atiende(IPHONE)).toBe(true);
    expect(f.atiende("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)")).toBe(true);
    expect(f.atiende(ANDROID)).toBe(false);
    expect(f.crearTarjetaDigital()).toBeInstanceOf(TarjetaAppleWallet);
  });
});

describe("TarjetaDigital: cualquier subclase se usa igual (Liskov)", () => {
  const casos: [string, TarjetaDigital, string][] = [
    ["TarjetaPWA", new TarjetaPWA(URL_BASE), "pwa"],
    ["TarjetaAppleWallet", new TarjetaAppleWallet(URL_BASE), "apple_wallet"],
  ];

  it.each(casos)("%s emite con su tipo y un enlace que lleva el token", async (_n, digital, tipo) => {
    const emision = await digital.emitir(tarjeta, cliente);
    expect(emision.tipo).toBe(tipo);
    expect(digital.tipo).toBe(tipo);
    expect(emision.enlace).toContain("tok-1");
    expect(emision.enlace.startsWith(URL_BASE)).toBe(true);
  });

  it.each(casos)("%s se puede actualizar sin fallar", async (_n, digital) => {
    await expect(digital.actualizar(tarjeta)).resolves.toBeUndefined();
  });
});
