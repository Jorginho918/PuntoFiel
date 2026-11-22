import { describe, expect, it } from "vitest";
import { MemoriaConsultaResumen } from "../../src/adaptadores/persistencia/MemoriaConsultaResumen";
import { MemoriaRepositorioCanjes } from "../../src/adaptadores/persistencia/MemoriaRepositorioCanjes";
import { MemoriaRepositorioClientes } from "../../src/adaptadores/persistencia/MemoriaRepositorioClientes";
import { MemoriaRepositorioMovimientos } from "../../src/adaptadores/persistencia/MemoriaRepositorioMovimientos";
import { MemoriaRepositorioTarjetas } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetas";
import { RelojFijo } from "../../src/adaptadores/reloj/RelojFijo";
import { ConsultarResumenPanel } from "../../src/aplicacion/ConsultarResumenPanel";
import { Canje } from "../../src/dominio/Canje";
import { Cliente } from "../../src/dominio/Cliente";
import { EstadoActiva } from "../../src/dominio/EstadoActiva";
import { EstadoPremioDisponible } from "../../src/dominio/EstadoPremioDisponible";
import { MovimientoSello } from "../../src/dominio/MovimientoSello";
import { Tarjeta } from "../../src/dominio/Tarjeta";

// Miércoles 25 nov 2026, 10:00 en Colombia. "Hoy" va de 05:00Z del 25 a 05:00Z del 26.
const AHORA = new Date("2026-11-25T15:00:00Z");
const HOY_09AM = new Date("2026-11-25T14:00:00Z");
const HOY_23_30 = new Date("2026-11-26T04:30:00Z"); // miércoles 23:30 en Colombia: todavía es hoy
const MANANA_00_10 = new Date("2026-11-26T05:10:00Z"); // jueves 00:10 en Colombia: ya no es hoy
const AYER_23_30 = new Date("2026-11-25T04:30:00Z"); // martes 23:30 en Colombia: ya no es hoy

function armar() {
  const clientes = new MemoriaRepositorioClientes();
  const tarjetas = new MemoriaRepositorioTarjetas();
  const movimientos = new MemoriaRepositorioMovimientos();
  const canjes = new MemoriaRepositorioCanjes();
  const caso = new ConsultarResumenPanel({
    resumen: new MemoriaConsultaResumen({ clientes, tarjetas, movimientos, canjes }),
    reloj: new RelojFijo(AHORA),
  });
  return { clientes, tarjetas, movimientos, canjes, caso };
}

const mov = (id: string, tarjetaId: string, cantidad: number, fecha: Date) =>
  new MovimientoSello(id, tarjetaId, cantidad, fecha, "qr_dinamico");

describe("ConsultarResumenPanel", () => {
  it("sin datos todo está en cero y la fecha es la de hoy en Colombia", async () => {
    const r = await armar().caso.ejecutar();
    expect(r).toEqual({
      fecha: "2026-11-25",
      clientes: { totales: 0, nuevosHoy: 0 },
      hoy: { sellos: 0, visitas: 0, canjes: 0 },
      canjesTotales: 0,
      premiosPendientes: 0,
      ultimosCanjes: [],
    });
  });

  it("cuenta los clientes y distingue los que se inscribieron hoy", async () => {
    const { clientes, caso } = armar();
    await clientes.guardar(new Cliente("c1", "Ana", "300", HOY_09AM));
    await clientes.guardar(new Cliente("c2", "Luis", "301", AYER_23_30));
    const r = await caso.ejecutar();
    expect(r.clientes).toEqual({ totales: 2, nuevosHoy: 1 });
  });

  it("suma los sellos y cuenta las visitas de hoy, con el día calculado en hora de Colombia", async () => {
    const { movimientos, caso } = armar();
    await movimientos.guardar(mov("m1", "t1", 1, HOY_09AM));
    await movimientos.guardar(mov("m2", "t1", 2, HOY_23_30));
    await movimientos.guardar(mov("m3", "t1", 5, AYER_23_30));
    await movimientos.guardar(mov("m4", "t1", 5, MANANA_00_10));
    const r = await caso.ejecutar();
    expect(r.hoy).toMatchObject({ sellos: 3, visitas: 2 });
  });

  it("cuenta los canjes de hoy y los totales", async () => {
    const { canjes, caso } = armar();
    await canjes.guardar(new Canje("k1", "t1", "Café gratis", HOY_09AM));
    await canjes.guardar(new Canje("k2", "t1", "Café gratis", AYER_23_30));
    const r = await caso.ejecutar();
    expect([r.hoy.canjes, r.canjesTotales]).toEqual([1, 2]);
  });

  it("cuenta las tarjetas con premio pendiente", async () => {
    const { tarjetas, caso } = armar();
    await tarjetas.guardar(new Tarjeta("t1", "c1", "a", 10, new EstadoPremioDisponible()));
    await tarjetas.guardar(new Tarjeta("t2", "c1", "b", 12, new EstadoPremioDisponible()));
    await tarjetas.guardar(new Tarjeta("t3", "c1", "c", 4, new EstadoActiva()));
    const r = await caso.ejecutar();
    expect(r.premiosPendientes).toBe(2);
  });

  it("lista los últimos canjes con el nombre del cliente, del más reciente al más antiguo", async () => {
    const { clientes, tarjetas, canjes, caso } = armar();
    await clientes.guardar(new Cliente("c1", "Ana", "300", AYER_23_30));
    await clientes.guardar(new Cliente("c2", "Luis", "301", AYER_23_30));
    await tarjetas.guardar(new Tarjeta("t1", "c1", "a", 0, new EstadoActiva()));
    await tarjetas.guardar(new Tarjeta("t2", "c2", "b", 0, new EstadoActiva()));
    await canjes.guardar(new Canje("k1", "t1", "Café gratis", AYER_23_30));
    await canjes.guardar(new Canje("k2", "t2", "Café gratis", HOY_09AM));

    const r = await caso.ejecutar();
    expect(r.ultimosCanjes).toEqual([
      { nombreCliente: "Luis", recompensa: "Café gratis", fecha: HOY_09AM },
      { nombreCliente: "Ana", recompensa: "Café gratis", fecha: AYER_23_30 },
    ]);
  });

  it("muestra como máximo los 10 últimos canjes", async () => {
    const { clientes, tarjetas, canjes, caso } = armar();
    await clientes.guardar(new Cliente("c1", "Ana", "300", AYER_23_30));
    await tarjetas.guardar(new Tarjeta("t1", "c1", "a", 0, new EstadoActiva()));
    for (let i = 0; i < 12; i++) {
      await canjes.guardar(new Canje(`k${i}`, "t1", "Café gratis", new Date(HOY_09AM.getTime() + i * 60_000)));
    }
    const r = await caso.ejecutar();
    expect(r.ultimosCanjes).toHaveLength(10);
    expect(r.ultimosCanjes[0]?.fecha).toEqual(new Date(HOY_09AM.getTime() + 11 * 60_000));
  });
});
