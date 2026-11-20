import { describe, expect, it } from "vitest";
import { FabricaGoogleWallet } from "../../src/adaptadores/tarjetas/FabricaGoogleWallet";
import { GoogleWalletAdapter } from "../../src/adaptadores/tarjetas/GoogleWalletAdapter";
import { TarjetaGoogleWallet } from "../../src/adaptadores/tarjetas/TarjetaGoogleWallet";
import { Cliente } from "../../src/dominio/Cliente";
import { SelloNormal } from "../../src/dominio/SelloNormal";
import { Tarjeta } from "../../src/dominio/Tarjeta";
import { ANDROID, IPHONE } from "./dispositivos";
import { ClienteGoogleWalletFalso } from "./google-falso";

const cliente = new Cliente("c1", "Ana", "300", new Date("2026-11-25T15:00:00Z"));

function armar() {
  const google = new ClienteGoogleWalletFalso();
  const adapter = new GoogleWalletAdapter(google, "3388", "3388.puntofiel");
  const tarjeta = Tarjeta.nueva("t1", "c1", "tok-1");
  return { google, adapter, tarjeta };
}

describe("GoogleWalletAdapter (traduce nuestro dominio al formato de Google)", () => {
  it("emitir crea el objeto de lealtad con el formato de Google y devuelve el enlace", async () => {
    const { google, adapter, tarjeta } = armar();
    tarjeta.sellar(new SelloNormal());

    const enlace = await adapter.emitir(tarjeta, cliente);

    expect(google.creados).toEqual([
      {
        id: "3388.t1",
        classId: "3388.puntofiel",
        state: "ACTIVE",
        accountId: "t1",
        accountName: "Ana",
        loyaltyPoints: { label: "Sellos", balance: { int: 1 } },
        textModulesData: [{ header: "Estado", body: "activa" }],
        barcode: { type: "QR_CODE", value: "tok-1" },
      },
    ]);
    expect(enlace).toBe("https://pay.google.com/gp/v/save/3388.t1");
  });

  it("actualizar envía solo los sellos y el estado del objeto existente", async () => {
    const { google, adapter, tarjeta } = armar();
    for (let i = 0; i < 10; i++) tarjeta.sellar(new SelloNormal());

    await adapter.actualizar(tarjeta);

    expect(google.actualizaciones).toEqual([
      {
        id: "3388.t1",
        cambios: {
          loyaltyPoints: { label: "Sellos", balance: { int: 10 } },
          textModulesData: [{ header: "Estado", body: "premio_disponible" }],
        },
      },
    ]);
  });
});

describe("TarjetaGoogleWallet y FabricaGoogleWallet", () => {
  it("la tarjeta emite con tipo google_wallet y el enlace del adaptador", async () => {
    const { adapter, tarjeta } = armar();
    const digital = new TarjetaGoogleWallet(adapter);
    expect(digital.tipo).toBe("google_wallet");
    expect(await digital.emitir(tarjeta, cliente)).toEqual({
      tipo: "google_wallet",
      enlace: "https://pay.google.com/gp/v/save/3388.t1",
    });
  });

  it("la tarjeta actualizar delega en el adaptador", async () => {
    const { google, adapter, tarjeta } = armar();
    await new TarjetaGoogleWallet(adapter).actualizar(tarjeta);
    expect(google.actualizaciones).toHaveLength(1);
  });

  it("la fábrica atiende Android, no iPhone, y crea TarjetaGoogleWallet", () => {
    const { adapter } = armar();
    const f = new FabricaGoogleWallet(adapter);
    expect(f.atiende(ANDROID)).toBe(true);
    expect(f.atiende(IPHONE)).toBe(false);
    expect(f.crearTarjetaDigital()).toBeInstanceOf(TarjetaGoogleWallet);
  });
});
