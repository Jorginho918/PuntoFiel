import { describe, expect, it } from "vitest";
import { MemoriaRepositorioCanjes } from "../../src/adaptadores/persistencia/MemoriaRepositorioCanjes";
import { MemoriaRepositorioClientes } from "../../src/adaptadores/persistencia/MemoriaRepositorioClientes";
import { MemoriaRepositorioMovimientos } from "../../src/adaptadores/persistencia/MemoriaRepositorioMovimientos";
import { MemoriaRepositorioTarjetas } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetas";
import { MemoriaRepositorioTarjetasDigitales } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetasDigitales";
import { RelojFijo } from "../../src/adaptadores/reloj/RelojFijo";
import { Canje } from "../../src/dominio/Canje";
import { Cliente } from "../../src/dominio/Cliente";
import { MovimientoSello } from "../../src/dominio/MovimientoSello";
import { SelloNormal } from "../../src/dominio/SelloNormal";
import { Tarjeta } from "../../src/dominio/Tarjeta";

const FECHA = new Date("2026-11-25T15:00:00Z");

describe("MemoriaRepositorioTarjetas", () => {
  it("devuelve null si no existe", async () => {
    expect(await new MemoriaRepositorioTarjetas().buscarPorId("x")).toBeNull();
  });

  it("guarda y recupera una tarjeta con sus sellos y estado", async () => {
    const repo = new MemoriaRepositorioTarjetas();
    const t = Tarjeta.nueva("t1", "c1", "tk");
    t.sellar(new SelloNormal());
    await repo.guardar(t);

    const leida = await repo.buscarPorId("t1");
    expect(leida?.sellos).toBe(1);
    expect(leida?.estado.nombre).toBe("activa");
    expect([leida?.clienteId, leida?.token]).toEqual(["c1", "tk"]);
  });

  it("devuelve copias: cambiar la tarjeta leída no cambia lo guardado hasta guardar()", async () => {
    const repo = new MemoriaRepositorioTarjetas();
    await repo.guardar(Tarjeta.nueva("t1", "c1", "tk"));

    const leida = await repo.buscarPorId("t1");
    leida?.sellar(new SelloNormal());
    expect((await repo.buscarPorId("t1"))?.sellos).toBe(0);

    if (leida) await repo.guardar(leida);
    expect((await repo.buscarPorId("t1"))?.sellos).toBe(1);
  });
});

describe("MemoriaRepositorioClientes", () => {
  it("guarda y recupera un cliente", async () => {
    const repo = new MemoriaRepositorioClientes();
    await repo.guardar(new Cliente("c1", "Ana", "300", FECHA));
    expect((await repo.buscarPorId("c1"))?.nombre).toBe("Ana");
    expect(await repo.buscarPorId("otro")).toBeNull();
  });
});

describe("MemoriaRepositorioMovimientos", () => {
  it("lista solo los movimientos de la tarjeta pedida", async () => {
    const repo = new MemoriaRepositorioMovimientos();
    await repo.guardar(new MovimientoSello("m1", "t1", 1, FECHA, "qr"));
    await repo.guardar(new MovimientoSello("m2", "t2", 1, FECHA, "qr"));
    await repo.guardar(new MovimientoSello("m3", "t1", 2, FECHA, "qr"));

    const de1 = await repo.listarPorTarjeta("t1");
    expect(de1.map((m) => m.id)).toEqual(["m1", "m3"]);
    expect(await repo.listarPorTarjeta("t9")).toEqual([]);
  });
});

describe("MemoriaRepositorioCanjes", () => {
  it("guarda canjes y los expone para las pruebas", async () => {
    const repo = new MemoriaRepositorioCanjes();
    await repo.guardar(new Canje("k1", "t1", "Café gratis", FECHA));
    expect(repo.todos().map((c) => c.id)).toEqual(["k1"]);
  });
});

describe("MemoriaRepositorioTarjetasDigitales", () => {
  it("recuerda el tipo de tarjeta digital de cada tarjeta", async () => {
    const repo = new MemoriaRepositorioTarjetasDigitales();
    await repo.guardar("t1", "google_wallet");
    expect(await repo.buscarTipo("t1")).toBe("google_wallet");
    expect(await repo.buscarTipo("t2")).toBeNull();
  });
});

describe("RelojFijo", () => {
  it("devuelve la hora fijada y permite avanzarla", () => {
    const reloj = new RelojFijo(FECHA);
    expect(reloj.ahora()).toEqual(FECHA);
    reloj.avanzarMinutos(15);
    expect(reloj.ahora()).toEqual(new Date("2026-11-25T15:15:00Z"));
  });
});
