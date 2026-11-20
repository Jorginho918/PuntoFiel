import { describe, expect, it } from "vitest";
import { FabricaAppleWallet } from "../../src/adaptadores/tarjetas/FabricaAppleWallet";
import { FabricaPWA } from "../../src/adaptadores/tarjetas/FabricaPWA";
import { SelectorDeFabrica } from "../../src/aplicacion/SelectorDeFabrica";
import { ANDROID, IPHONE } from "../adaptadores/dispositivos";

const URL_BASE = "https://puntofiel.test";
const pwa = new FabricaPWA(URL_BASE);
const apple = new FabricaAppleWallet(URL_BASE);

describe("SelectorDeFabrica", () => {
  it("sin fábricas especiales todo dispositivo recibe la PWA", () => {
    const s = new SelectorDeFabrica([], pwa);
    expect(s.fabricaPara(ANDROID)).toBe(pwa);
    expect(s.fabricaPara(IPHONE)).toBe(pwa);
    expect(s.fabricaPara("")).toBe(pwa);
  });

  it("OCP: registrar la fábrica de Apple cambia el resultado sin modificar ninguna clase", () => {
    const s = new SelectorDeFabrica([apple], pwa);
    expect(s.fabricaPara(IPHONE)).toBe(apple);
    expect(s.fabricaPara(ANDROID)).toBe(pwa);
  });

  it("tarjetaDeTipo encuentra la tarjeta digital por su tipo, incluida la por defecto", () => {
    const s = new SelectorDeFabrica([apple], pwa);
    expect(s.tarjetaDeTipo("apple_wallet")?.tipo).toBe("apple_wallet");
    expect(s.tarjetaDeTipo("pwa")?.tipo).toBe("pwa");
  });

  it("tarjetaDeTipo devuelve null si el tipo no existe", () => {
    expect(new SelectorDeFabrica([apple], pwa).tarjetaDeTipo("otro")).toBeNull();
  });
});
