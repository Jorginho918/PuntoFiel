import { describe, expect, it } from "vitest";
import { MemoriaRepositorioClientes } from "../../src/adaptadores/persistencia/MemoriaRepositorioClientes";
import { MemoriaRepositorioMovimientos } from "../../src/adaptadores/persistencia/MemoriaRepositorioMovimientos";
import { MemoriaRepositorioTarjetas } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetas";
import { MemoriaRepositorioTarjetasDigitales } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetasDigitales";
import { RelojFijo } from "../../src/adaptadores/reloj/RelojFijo";
import { FabricaGoogleWallet } from "../../src/adaptadores/tarjetas/FabricaGoogleWallet";
import { FabricaPWA } from "../../src/adaptadores/tarjetas/FabricaPWA";
import { GoogleWalletAdapter } from "../../src/adaptadores/tarjetas/GoogleWalletAdapter";
import { ConsultarTarjeta } from "../../src/aplicacion/ConsultarTarjeta";
import { InscribirCliente } from "../../src/aplicacion/InscribirCliente";
import { SelectorDeFabrica } from "../../src/aplicacion/SelectorDeFabrica";
import {
  AutorizacionRequeridaError,
  ClienteNoEncontradoError,
  DatosClienteInvalidosError,
  TarjetaNoEncontradaError,
} from "../../src/dominio/errores";
import { EstadoActiva } from "../../src/dominio/EstadoActiva";
import { MovimientoSello } from "../../src/dominio/MovimientoSello";
import { ProductoGratis } from "../../src/dominio/ProductoGratis";
import { Tarjeta } from "../../src/dominio/Tarjeta";
import { ANDROID, IPHONE } from "../adaptadores/dispositivos";
import { ClienteGoogleWalletFalso } from "../adaptadores/google-falso";
import { GeneradorSecuencial } from "./dobles";

const AHORA = new Date("2026-11-25T15:00:00Z");

function armar() {
  const clientes = new MemoriaRepositorioClientes();
  const tarjetas = new MemoriaRepositorioTarjetas();
  const movimientos = new MemoriaRepositorioMovimientos();
  const digitales = new MemoriaRepositorioTarjetasDigitales();
  const google = new ClienteGoogleWalletFalso();
  const fabricas = new SelectorDeFabrica(
    [new FabricaGoogleWallet(new GoogleWalletAdapter(google, "3388", "3388.puntofiel"))],
    new FabricaPWA("https://puntofiel.test"),
  );
  const inscribir = new InscribirCliente({
    clientes,
    tarjetas,
    digitales,
    fabricas,
    reloj: new RelojFijo(AHORA),
    generador: new GeneradorSecuencial(),
  });
  const consultar = new ConsultarTarjeta({
    tarjetas,
    movimientos,
    clientes,
    recompensa: new ProductoGratis("Café"),
  });
  return { clientes, tarjetas, movimientos, digitales, google, inscribir, consultar };
}

describe("InscribirCliente", () => {
  it("crea el cliente y su tarjeta Activa con 0 sellos", async () => {
    const { inscribir, clientes, tarjetas } = armar();

    const r = await inscribir.ejecutar({ nombre: "Ana", telefono: "300", autorizaDatos: true });

    const cliente = await clientes.buscarPorId(r.clienteId);
    const tarjeta = await tarjetas.buscarPorId(r.tarjetaId);
    expect(cliente?.nombre).toBe("Ana");
    expect(cliente?.fechaAutorizacion).toEqual(AHORA);
    expect(tarjeta?.clienteId).toBe(r.clienteId);
    expect(tarjeta?.sellos).toBe(0);
    expect(tarjeta?.estado.nombre).toBe("activa");
    expect(tarjeta?.token).toBe(r.token);
  });

  it("guarda la fecha de nacimiento si se da", async () => {
    const { inscribir, clientes } = armar();
    const r = await inscribir.ejecutar({
      nombre: "Ana",
      telefono: "300",
      autorizaDatos: true,
      fechaNacimiento: "1990-11-25",
    });
    expect((await clientes.buscarPorId(r.clienteId))?.fechaNacimiento).toBe("1990-11-25");
  });

  it("sin autorización de datos no crea nada", async () => {
    const { inscribir, tarjetas } = armar();
    await expect(
      inscribir.ejecutar({ nombre: "Ana", telefono: "300", autorizaDatos: false }),
    ).rejects.toThrow(AutorizacionRequeridaError);
    expect(await tarjetas.buscarPorId("id-2")).toBeNull();
  });

  it("con datos inválidos lanza el error de dominio y no crea nada", async () => {
    const { inscribir, clientes } = armar();
    await expect(
      inscribir.ejecutar({ nombre: "", telefono: "300", autorizaDatos: true }),
    ).rejects.toThrow(DatosClienteInvalidosError);
    expect(await clientes.buscarPorId("id-1")).toBeNull();
  });
});

describe("InscribirCliente: tarjeta digital (Factory Method)", () => {
  const datos = { nombre: "Ana", telefono: "300", autorizaDatos: true };

  it("desde Android emite una tarjeta de Google Wallet y recuerda su tipo", async () => {
    const { inscribir, google, digitales } = armar();
    const r = await inscribir.ejecutar({ ...datos, dispositivo: ANDROID });

    expect(r.tarjetaDigital.tipo).toBe("google_wallet");
    expect(r.tarjetaDigital.enlace).toContain("pay.google.com");
    expect(google.creados).toHaveLength(1);
    expect(google.creados[0]?.accountId).toBe(r.tarjetaId);
    expect(await digitales.buscarTipo(r.tarjetaId)).toBe("google_wallet");
  });

  it("desde iPhone emite la PWA y no llama a Google", async () => {
    const { inscribir, google, digitales } = armar();
    const r = await inscribir.ejecutar({ ...datos, dispositivo: IPHONE });

    expect(r.tarjetaDigital.tipo).toBe("pwa");
    expect(r.tarjetaDigital.enlace).toContain(r.token);
    expect(google.creados).toHaveLength(0);
    expect(await digitales.buscarTipo(r.tarjetaId)).toBe("pwa");
  });

  it("sin dispositivo emite la PWA", async () => {
    const { inscribir } = armar();
    const r = await inscribir.ejecutar(datos);
    expect(r.tarjetaDigital.tipo).toBe("pwa");
  });
});

describe("ConsultarTarjeta", () => {
  it("devuelve sellos, estado e historial", async () => {
    const { inscribir, consultar, movimientos } = armar();
    const { tarjetaId, clienteId, token } = await inscribir.ejecutar({
      nombre: "Ana",
      telefono: "300",
      autorizaDatos: true,
    });
    await movimientos.guardar(new MovimientoSello("m1", tarjetaId, 1, AHORA, "qr_dinamico"));

    const r = await consultar.ejecutar({ token });

    expect(r).toEqual({
      tarjetaId,
      clienteId,
      nombreCliente: "Ana",
      recompensa: "Café gratis",
      sellos: 0,
      estado: "activa",
      sellosParaPremio: 10,
      historial: [{ cantidad: 1, fecha: AHORA, origen: "qr_dinamico" }],
    });
  });

  it("lanza ClienteNoEncontradoError si la tarjeta apunta a un cliente que no existe", async () => {
    const { consultar, tarjetas } = armar();
    await tarjetas.guardar(new Tarjeta("t-huerfana", "c-fantasma", "tok-huerfano", 0, new EstadoActiva()));
    await expect(consultar.ejecutar({ token: "tok-huerfano" })).rejects.toThrow(ClienteNoEncontradoError);
  });

  it("lanza TarjetaNoEncontradaError si no existe", async () => {
    const { consultar } = armar();
    await expect(consultar.ejecutar({ token: "nada" })).rejects.toThrow(
      TarjetaNoEncontradaError,
    );
  });
});
