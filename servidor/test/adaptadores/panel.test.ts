import { describe, expect, it } from "vitest";
import { ActualizadorPanel } from "../../src/adaptadores/notificaciones/ActualizadorPanel";
import { PublicadorEnMemoria } from "../../src/adaptadores/notificaciones/PublicadorEnMemoria";
import { PremioCanjeado, SelloAgregado } from "../../src/dominio/eventos";
import { RegistroErroresEspia } from "../aplicacion/dobles";

const MIERCOLES_10AM = new Date("2026-11-25T15:00:00Z");
const MIERCOLES_3PM = new Date("2026-11-25T20:00:00Z");
// 23:30 en Colombia del miércoles = 04:30 UTC del jueves
const MIERCOLES_NOCHE = new Date("2026-11-26T04:30:00Z");
const JUEVES_10AM = new Date("2026-11-26T15:00:00Z");

function armar() {
  const panel = new ActualizadorPanel();
  const publicador = new PublicadorEnMemoria(new RegistroErroresEspia());
  publicador.suscribir(SelloAgregado, panel.alSellar);
  publicador.suscribir(PremioCanjeado, panel.alCanjear);
  return { panel, publicador };
}

const sello = (cantidad: number, fecha: Date) => new SelloAgregado("t1", "c1", cantidad, cantidad, fecha);
const canje = (fecha: Date) => new PremioCanjeado("t1", "c1", "Café gratis", 0, fecha);

describe("ActualizadorPanel", () => {
  it("empieza en cero", () => {
    const { panel } = armar();
    expect(panel.sellosDelDia(MIERCOLES_10AM)).toBe(0);
    expect(panel.canjesDelDia(MIERCOLES_10AM)).toBe(0);
  });

  it("suma los sellos del día según la cantidad de cada evento", async () => {
    const { panel, publicador } = armar();
    await publicador.publicar(sello(1, MIERCOLES_10AM));
    await publicador.publicar(sello(2, MIERCOLES_3PM));
    expect(panel.sellosDelDia(MIERCOLES_10AM)).toBe(3);
  });

  it("cuenta los canjes del día", async () => {
    const { panel, publicador } = armar();
    await publicador.publicar(canje(MIERCOLES_10AM));
    await publicador.publicar(canje(MIERCOLES_3PM));
    expect(panel.canjesDelDia(MIERCOLES_10AM)).toBe(2);
  });

  it("separa los días", async () => {
    const { panel, publicador } = armar();
    await publicador.publicar(sello(1, MIERCOLES_10AM));
    await publicador.publicar(sello(2, JUEVES_10AM));
    expect(panel.sellosDelDia(MIERCOLES_10AM)).toBe(1);
    expect(panel.sellosDelDia(JUEVES_10AM)).toBe(2);
  });

  it("el día se cuenta en hora de Colombia, no en UTC", async () => {
    const { panel, publicador } = armar();
    await publicador.publicar(sello(1, MIERCOLES_NOCHE));
    expect(panel.sellosDelDia(MIERCOLES_10AM)).toBe(1);
    expect(panel.sellosDelDia(JUEVES_10AM)).toBe(0);
  });

  it("los sellos no se mezclan con los canjes", async () => {
    const { panel, publicador } = armar();
    await publicador.publicar(sello(1, MIERCOLES_10AM));
    expect(panel.canjesDelDia(MIERCOLES_10AM)).toBe(0);
  });
});
