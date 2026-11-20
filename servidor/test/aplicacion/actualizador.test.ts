import { describe, expect, it } from "vitest";
import { MemoriaRepositorioTarjetas } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetas";
import { MemoriaRepositorioTarjetasDigitales } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetasDigitales";
import { FabricaGoogleWallet } from "../../src/adaptadores/tarjetas/FabricaGoogleWallet";
import { FabricaPWA } from "../../src/adaptadores/tarjetas/FabricaPWA";
import { GoogleWalletAdapter } from "../../src/adaptadores/tarjetas/GoogleWalletAdapter";
import { ActualizadorTarjetaDigital } from "../../src/aplicacion/ActualizadorTarjetaDigital";
import { SelectorDeFabrica } from "../../src/aplicacion/SelectorDeFabrica";
import { EstadoActiva } from "../../src/dominio/EstadoActiva";
import { SelloAgregado } from "../../src/dominio/eventos";
import { Tarjeta } from "../../src/dominio/Tarjeta";
import { ClienteGoogleWalletFalso } from "../adaptadores/google-falso";

const FECHA = new Date("2026-11-25T15:00:00Z");
const evento = new SelloAgregado("t1", "c1", 1, 3, FECHA);

async function armar(tipo: string | null) {
  const google = new ClienteGoogleWalletFalso();
  const tarjetas = new MemoriaRepositorioTarjetas();
  const digitales = new MemoriaRepositorioTarjetasDigitales();
  await tarjetas.guardar(new Tarjeta("t1", "c1", "tok-1", 3, new EstadoActiva()));
  if (tipo !== null) await digitales.guardar("t1", tipo);

  const fabricas = new SelectorDeFabrica(
    [new FabricaGoogleWallet(new GoogleWalletAdapter(google, "3388", "3388.puntofiel"))],
    new FabricaPWA("https://puntofiel.test"),
  );
  return { google, observador: new ActualizadorTarjetaDigital({ tarjetas, digitales, fabricas }) };
}

describe("ActualizadorTarjetaDigital", () => {
  it("si la tarjeta es de Google Wallet, empuja los sellos actuales a Google", async () => {
    const { google, observador } = await armar("google_wallet");
    await observador.manejar(evento);
    expect(google.actualizaciones).toHaveLength(1);
    expect(google.actualizaciones[0]?.id).toBe("3388.t1");
    expect(google.actualizaciones[0]?.cambios.loyaltyPoints?.balance.int).toBe(3);
  });

  it("si la tarjeta es PWA no llama a Google", async () => {
    const { google, observador } = await armar("pwa");
    await observador.manejar(evento);
    expect(google.actualizaciones).toHaveLength(0);
  });

  it("si la tarjeta no tiene tarjeta digital registrada no hace nada", async () => {
    const { google, observador } = await armar(null);
    await expect(observador.manejar(evento)).resolves.toBeUndefined();
    expect(google.actualizaciones).toHaveLength(0);
  });

  it("si el tipo guardado ya no existe no hace nada", async () => {
    const { google, observador } = await armar("tipo_viejo");
    await expect(observador.manejar(evento)).resolves.toBeUndefined();
    expect(google.actualizaciones).toHaveLength(0);
  });

  it("si Google falla, el error sube (el publicador lo atrapa y lo registra)", async () => {
    const { google, observador } = await armar("google_wallet");
    google.caido = true;
    await expect(observador.manejar(evento)).rejects.toThrow("Google no responde");
  });
});
