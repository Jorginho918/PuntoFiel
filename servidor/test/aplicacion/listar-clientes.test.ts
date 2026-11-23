import { describe, expect, it } from "vitest";
import { MemoriaConsultaClientesPanel } from "../../src/adaptadores/persistencia/MemoriaConsultaClientesPanel";
import { MemoriaRepositorioClientes } from "../../src/adaptadores/persistencia/MemoriaRepositorioClientes";
import { MemoriaRepositorioMovimientos } from "../../src/adaptadores/persistencia/MemoriaRepositorioMovimientos";
import { MemoriaRepositorioTarjetas } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetas";
import { ListarClientesPanel } from "../../src/aplicacion/ListarClientesPanel";
import { Cliente } from "../../src/dominio/Cliente";
import { EstadoActiva } from "../../src/dominio/EstadoActiva";
import { EstadoPremioDisponible } from "../../src/dominio/EstadoPremioDisponible";
import { MovimientoSello } from "../../src/dominio/MovimientoSello";
import { Tarjeta } from "../../src/dominio/Tarjeta";

const dia = (n: number) => new Date(Date.UTC(2026, 10, n, 15, 0, 0));

function armar() {
  const clientes = new MemoriaRepositorioClientes();
  const tarjetas = new MemoriaRepositorioTarjetas();
  const movimientos = new MemoriaRepositorioMovimientos();
  const caso = new ListarClientesPanel({ clientes: new MemoriaConsultaClientesPanel({ clientes, tarjetas, movimientos }) });

  async function agregar(n: number, nombre: string, telefono: string, sellos = 0) {
    await clientes.guardar(new Cliente(`c${n}`, nombre, telefono, dia(n)));
    await tarjetas.guardar(new Tarjeta(`t${n}`, `c${n}`, `tok${n}`, sellos, new EstadoActiva()));
  }
  return { clientes, tarjetas, movimientos, caso, agregar };
}

describe("ListarClientesPanel", () => {
  it("sin clientes devuelve una lista vacía", async () => {
    expect(await armar().caso.ejecutar({})).toEqual({ clientes: [], hayMas: false });
  });

  it("lista del cliente más reciente al más antiguo, con sus sellos y su estado", async () => {
    const { tarjetas, caso, agregar } = armar();
    await agregar(1, "Ana", "300", 3);
    await agregar(2, "Luis", "301");
    await tarjetas.guardar(new Tarjeta("t2", "c2", "tok2", 10, new EstadoPremioDisponible()));
    const r = await caso.ejecutar({});
    expect(r.clientes.map((c) => c.nombre)).toEqual(["Luis", "Ana"]);
    expect(r.clientes[0]).toMatchObject({ telefono: "301", sellos: 10, estado: "premio_disponible", inscritoEn: dia(2) });
    expect(r.clientes[1]).toMatchObject({ sellos: 3, estado: "activa" });
  });

  it("muestra la fecha del último sello, o null si todavía no ha sellado", async () => {
    const { movimientos, caso, agregar } = armar();
    await agregar(1, "Ana", "300");
    await agregar(2, "Luis", "301");
    await movimientos.guardar(new MovimientoSello("m1", "t1", 1, dia(5), "qr"));
    await movimientos.guardar(new MovimientoSello("m2", "t1", 1, dia(9), "qr"));
    await movimientos.guardar(new MovimientoSello("m3", "t1", 1, dia(7), "qr"));
    const r = await caso.ejecutar({});
    expect(r.clientes.find((c) => c.nombre === "Ana")?.ultimaVisita).toEqual(dia(9));
    expect(r.clientes.find((c) => c.nombre === "Luis")?.ultimaVisita).toBeNull();
  });

  it("un cliente sin tarjeta aparece con 0 sellos y el estado «sin_tarjeta»", async () => {
    const { clientes, caso } = armar();
    await clientes.guardar(new Cliente("c1", "Ana", "300", dia(1)));
    const r = await caso.ejecutar({});
    expect(r.clientes[0]).toMatchObject({ sellos: 0, estado: "sin_tarjeta", ultimaVisita: null });
  });

  it("busca por nombre sin importar mayúsculas, y por teléfono", async () => {
    const { caso, agregar } = armar();
    await agregar(1, "Ana Gómez", "3001112222");
    await agregar(2, "Luis Pérez", "3109998888");
    expect((await caso.ejecutar({ buscar: "ANA" })).clientes.map((c) => c.nombre)).toEqual(["Ana Gómez"]);
    expect((await caso.ejecutar({ buscar: "9998" })).clientes.map((c) => c.nombre)).toEqual(["Luis Pérez"]);
    expect((await caso.ejecutar({ buscar: "nadie" })).clientes).toEqual([]);
  });

  it("una búsqueda vacía o de solo espacios trae a todos", async () => {
    const { caso, agregar } = armar();
    await agregar(1, "Ana", "300");
    await agregar(2, "Luis", "301");
    expect((await caso.ejecutar({ buscar: "   " })).clientes).toHaveLength(2);
    expect((await caso.ejecutar({})).clientes).toHaveLength(2);
  });

  it("ignora los caracteres especiales de la búsqueda en vez de romperse", async () => {
    const { caso, agregar } = armar();
    await agregar(1, "Ana", "300");
    expect((await caso.ejecutar({ buscar: "Ana,(%_*\"" })).clientes.map((c) => c.nombre)).toEqual(["Ana"]);
  });

  it("muestra como máximo 50 clientes y avisa si hay más", async () => {
    const { caso, agregar } = armar();
    for (let i = 1; i <= 51; i++) await agregar(i, `Cliente ${i}`, `300${i}`);
    const r = await caso.ejecutar({});
    expect(r.clientes).toHaveLength(50);
    expect(r.hayMas).toBe(true);
    expect(r.clientes[0]?.nombre).toBe("Cliente 51");
  });

  it("con exactamente 50 clientes no dice que hay más", async () => {
    const { caso, agregar } = armar();
    for (let i = 1; i <= 50; i++) await agregar(i, `Cliente ${i}`, `300${i}`);
    expect((await caso.ejecutar({})).hayMas).toBe(false);
  });
});
