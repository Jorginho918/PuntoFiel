import { describe, expect, it } from "vitest";
import { MemoriaRepositorioClientes } from "../../src/adaptadores/persistencia/MemoriaRepositorioClientes";
import { MemoriaRepositorioMovimientos } from "../../src/adaptadores/persistencia/MemoriaRepositorioMovimientos";
import { MemoriaRepositorioTarjetas } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetas";
import { RelojFijo } from "../../src/adaptadores/reloj/RelojFijo";
import { ConsultarTarjeta } from "../../src/aplicacion/ConsultarTarjeta";
import { InscribirCliente } from "../../src/aplicacion/InscribirCliente";
import {
  AutorizacionRequeridaError,
  DatosClienteInvalidosError,
  TarjetaNoEncontradaError,
} from "../../src/dominio/errores";
import { MovimientoSello } from "../../src/dominio/MovimientoSello";
import { GeneradorSecuencial } from "./dobles";

const AHORA = new Date("2026-11-25T15:00:00Z");

function armar() {
  const clientes = new MemoriaRepositorioClientes();
  const tarjetas = new MemoriaRepositorioTarjetas();
  const movimientos = new MemoriaRepositorioMovimientos();
  const inscribir = new InscribirCliente({
    clientes,
    tarjetas,
    reloj: new RelojFijo(AHORA),
    generador: new GeneradorSecuencial(),
  });
  const consultar = new ConsultarTarjeta({ tarjetas, movimientos });
  return { clientes, tarjetas, movimientos, inscribir, consultar };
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

describe("ConsultarTarjeta", () => {
  it("devuelve sellos, estado e historial", async () => {
    const { inscribir, consultar, movimientos } = armar();
    const { tarjetaId, clienteId } = await inscribir.ejecutar({
      nombre: "Ana",
      telefono: "300",
      autorizaDatos: true,
    });
    await movimientos.guardar(new MovimientoSello("m1", tarjetaId, 1, AHORA, "qr_dinamico"));

    const r = await consultar.ejecutar({ tarjetaId });

    expect(r).toEqual({
      tarjetaId,
      clienteId,
      sellos: 0,
      estado: "activa",
      sellosParaPremio: 10,
      historial: [{ cantidad: 1, fecha: AHORA, origen: "qr_dinamico" }],
    });
  });

  it("lanza TarjetaNoEncontradaError si no existe", async () => {
    const { consultar } = armar();
    await expect(consultar.ejecutar({ tarjetaId: "nada" })).rejects.toThrow(
      TarjetaNoEncontradaError,
    );
  });
});
