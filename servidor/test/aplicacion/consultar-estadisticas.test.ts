import { describe, expect, it } from "vitest";
import { MemoriaConsultaEstadisticas } from "../../src/adaptadores/persistencia/MemoriaConsultaEstadisticas";
import { MemoriaRepositorioCanjes } from "../../src/adaptadores/persistencia/MemoriaRepositorioCanjes";
import { MemoriaRepositorioClientes } from "../../src/adaptadores/persistencia/MemoriaRepositorioClientes";
import { MemoriaRepositorioMovimientos } from "../../src/adaptadores/persistencia/MemoriaRepositorioMovimientos";
import { RelojFijo } from "../../src/adaptadores/reloj/RelojFijo";
import { ConsultarEstadisticasPanel } from "../../src/aplicacion/ConsultarEstadisticasPanel";
import { Canje } from "../../src/dominio/Canje";
import { Cliente } from "../../src/dominio/Cliente";
import { MovimientoSello } from "../../src/dominio/MovimientoSello";

// Miércoles 25 nov 2026, 10:00 en Colombia. Los 7 días van del jueves 19 al miércoles 25.
const AHORA = new Date("2026-11-25T15:00:00Z");
const HOY_09AM = new Date("2026-11-25T14:00:00Z");
const HOY_23_30 = new Date("2026-11-26T04:30:00Z"); // miércoles 23:30 en Colombia: todavía es el 25
const MANANA_00_10 = new Date("2026-11-26T05:10:00Z"); // jueves 00:10 en Colombia: no entra
const MARTES_23_30 = new Date("2026-11-25T04:30:00Z"); // martes 23:30 en Colombia: es el 24
const PRIMER_DIA_00_00 = new Date("2026-11-19T05:00:00Z"); // jueves 19, medianoche en Colombia: entra
const ANTES_DEL_PRIMER_DIA = new Date("2026-11-19T04:59:00Z"); // miércoles 18 23:59 en Colombia: no entra

function armar() {
  const clientes = new MemoriaRepositorioClientes();
  const movimientos = new MemoriaRepositorioMovimientos();
  const canjes = new MemoriaRepositorioCanjes();
  const caso = new ConsultarEstadisticasPanel({
    estadisticas: new MemoriaConsultaEstadisticas({ clientes, movimientos, canjes }),
    reloj: new RelojFijo(AHORA),
  });
  return { clientes, movimientos, canjes, caso };
}

const mov = (id: string, cantidad: number, fecha: Date) => new MovimientoSello(id, "t1", cantidad, fecha, "qr_dinamico");

describe("ConsultarEstadisticasPanel", () => {
  it("devuelve los últimos 7 días, del más antiguo al de hoy, con las fechas de Colombia", async () => {
    const r = await armar().caso.ejecutar();
    expect(r.dias.map((d) => d.fecha)).toEqual([
      "2026-11-19",
      "2026-11-20",
      "2026-11-21",
      "2026-11-22",
      "2026-11-23",
      "2026-11-24",
      "2026-11-25",
    ]);
  });

  it("sin datos todo está en cero", async () => {
    const r = await armar().caso.ejecutar();
    const cero = { sellos: 0, visitas: 0, canjes: 0, clientesNuevos: 0 };
    expect(r.dias.every((d) => d.sellos + d.visitas + d.canjes + d.clientesNuevos === 0)).toBe(true);
    expect(r.totales).toEqual(cero);
  });

  it("pone cada sello en su día, con el día calculado en hora de Colombia", async () => {
    const { movimientos, caso } = armar();
    await movimientos.guardar(mov("m1", 1, HOY_09AM));
    await movimientos.guardar(mov("m2", 2, HOY_23_30)); // sigue siendo el 25
    await movimientos.guardar(mov("m3", 4, MARTES_23_30)); // es el 24
    const r = await caso.ejecutar();
    const dia = (fecha: string) => r.dias.find((d) => d.fecha === fecha);
    expect(dia("2026-11-25")).toMatchObject({ sellos: 3, visitas: 2 });
    expect(dia("2026-11-24")).toMatchObject({ sellos: 4, visitas: 1 });
    expect(dia("2026-11-23")).toMatchObject({ sellos: 0, visitas: 0 });
  });

  it("incluye la medianoche del primer día y deja fuera lo anterior y lo de mañana", async () => {
    const { movimientos, caso } = armar();
    await movimientos.guardar(mov("m1", 1, PRIMER_DIA_00_00));
    await movimientos.guardar(mov("m2", 10, ANTES_DEL_PRIMER_DIA));
    await movimientos.guardar(mov("m3", 10, MANANA_00_10));
    const r = await caso.ejecutar();
    expect(r.dias[0]).toMatchObject({ fecha: "2026-11-19", sellos: 1, visitas: 1 });
    expect(r.totales.sellos).toBe(1);
  });

  it("cuenta los canjes y los clientes nuevos de cada día", async () => {
    const { clientes, canjes, caso } = armar();
    await canjes.guardar(new Canje("k1", "t1", "Café gratis", HOY_09AM));
    await canjes.guardar(new Canje("k2", "t1", "Café gratis", MARTES_23_30));
    await clientes.guardar(new Cliente("c1", "Ana", "300", MARTES_23_30));
    await clientes.guardar(new Cliente("c2", "Luis", "301", HOY_09AM));
    await clientes.guardar(new Cliente("c3", "Eva", "302", HOY_09AM));
    const r = await caso.ejecutar();
    expect(r.dias.at(-1)).toMatchObject({ fecha: "2026-11-25", canjes: 1, clientesNuevos: 2 });
    expect(r.dias.at(-2)).toMatchObject({ fecha: "2026-11-24", canjes: 1, clientesNuevos: 1 });
  });

  it("los totales son la suma de los 7 días", async () => {
    const { movimientos, canjes, clientes, caso } = armar();
    await movimientos.guardar(mov("m1", 1, HOY_09AM));
    await movimientos.guardar(mov("m2", 2, MARTES_23_30));
    await canjes.guardar(new Canje("k1", "t1", "Café gratis", HOY_09AM));
    await clientes.guardar(new Cliente("c1", "Ana", "300", PRIMER_DIA_00_00));
    const r = await caso.ejecutar();
    expect(r.totales).toEqual({ sellos: 3, visitas: 2, canjes: 1, clientesNuevos: 1 });
  });
});
