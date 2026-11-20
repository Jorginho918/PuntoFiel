import { describe, expect, it } from "vitest";
import { MemoriaRepositorioCanjes } from "../../src/adaptadores/persistencia/MemoriaRepositorioCanjes";
import { MemoriaRepositorioTarjetas } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetas";
import { RelojFijo } from "../../src/adaptadores/reloj/RelojFijo";
import { CanjearPremio } from "../../src/aplicacion/CanjearPremio";
import { DescuentoPorcentaje } from "../../src/dominio/DescuentoPorcentaje";
import {
  PremioNoDisponibleError,
  TarjetaBloqueadaError,
  TarjetaNoEncontradaError,
} from "../../src/dominio/errores";
import { EstadoActiva } from "../../src/dominio/EstadoActiva";
import { EstadoPremioDisponible } from "../../src/dominio/EstadoPremioDisponible";
import { PremioCanjeado } from "../../src/dominio/eventos";
import { ProductoGratis } from "../../src/dominio/ProductoGratis";
import type { Recompensa } from "../../src/dominio/Recompensa";
import { Tarjeta } from "../../src/dominio/Tarjeta";
import type { EstadoTarjeta } from "../../src/dominio/EstadoTarjeta";
import { GeneradorSecuencial, PublicadorEspia } from "./dobles";

const AHORA = new Date("2026-11-25T15:00:00Z");

async function armar(sellos: number, estado: EstadoTarjeta, recompensa: Recompensa = new ProductoGratis("Café")) {
  const tarjetas = new MemoriaRepositorioTarjetas();
  const canjes = new MemoriaRepositorioCanjes();
  const publicador = new PublicadorEspia();
  await tarjetas.guardar(new Tarjeta("t1", "c1", "tk", sellos, estado));
  const caso = new CanjearPremio({
    tarjetas,
    canjes,
    recompensa,
    reloj: new RelojFijo(AHORA),
    publicador,
    generador: new GeneradorSecuencial(),
  });
  return { caso, tarjetas, canjes, publicador };
}

const entrada = { tarjetaId: "t1" };

describe("CanjearPremio", () => {
  it("con 10 sellos entrega el premio, deja 0 y vuelve a Activa", async () => {
    const { caso, tarjetas } = await armar(10, new EstadoPremioDisponible());
    const r = await caso.ejecutar(entrada);
    expect(r).toEqual({ tarjetaId: "t1", recompensa: "Café gratis", sellosRestantes: 0, estado: "activa" });
    const t = await tarjetas.buscarPorId("t1");
    expect([t?.sellos, t?.estado.nombre]).toEqual([0, "activa"]);
  });

  it("con 12 sellos conserva los 2 sobrantes", async () => {
    const { caso } = await armar(12, new EstadoPremioDisponible());
    const r = await caso.ejecutar(entrada);
    expect([r.sellosRestantes, r.estado]).toEqual([2, "activa"]);
  });

  it("con 20 sellos sigue en PremioDisponible", async () => {
    const { caso } = await armar(20, new EstadoPremioDisponible());
    const r = await caso.ejecutar(entrada);
    expect([r.sellosRestantes, r.estado]).toEqual([10, "premio_disponible"]);
  });

  it("registra el canje con la descripción y la fecha", async () => {
    const { caso, canjes } = await armar(10, new EstadoPremioDisponible());
    await caso.ejecutar(entrada);
    expect(canjes.todos()).toHaveLength(1);
    expect(canjes.todos()[0]).toMatchObject({ tarjetaId: "t1", recompensa: "Café gratis", fecha: AHORA });
  });

  it("publica PremioCanjeado", async () => {
    const { caso, publicador } = await armar(12, new EstadoPremioDisponible());
    await caso.ejecutar(entrada);
    expect(publicador.publicados).toHaveLength(1);
    expect(publicador.publicados[0]).toBeInstanceOf(PremioCanjeado);
    expect(publicador.publicados[0]).toMatchObject({
      tarjetaId: "t1",
      clienteId: "c1",
      recompensa: "Café gratis",
      sellosRestantes: 2,
      ocurridoEn: AHORA,
    });
  });

  it("Liskov: el mismo caso de uso canjea cualquier Recompensa", async () => {
    const { caso } = await armar(10, new EstadoPremioDisponible(), new DescuentoPorcentaje(20));
    expect((await caso.ejecutar(entrada)).recompensa).toBe("20% de descuento");
  });
});

describe("CanjearPremio: errores (no dejan nada a medias)", () => {
  it("sin premio disponible", async () => {
    const { caso, tarjetas, canjes, publicador } = await armar(5, new EstadoActiva());
    await expect(caso.ejecutar(entrada)).rejects.toThrow(PremioNoDisponibleError);
    expect((await tarjetas.buscarPorId("t1"))?.sellos).toBe(5);
    expect(canjes.todos()).toHaveLength(0);
    expect(publicador.publicados).toHaveLength(0);
  });

  it("tarjeta bloqueada aunque tenga premio", async () => {
    const { caso, tarjetas, canjes } = await armar(10, new EstadoPremioDisponible().bloquear());
    await expect(caso.ejecutar(entrada)).rejects.toThrow(TarjetaBloqueadaError);
    expect((await tarjetas.buscarPorId("t1"))?.sellos).toBe(10);
    expect(canjes.todos()).toHaveLength(0);
  });

  it("tarjeta inexistente", async () => {
    const { caso } = await armar(10, new EstadoPremioDisponible());
    await expect(caso.ejecutar({ tarjetaId: "nada" })).rejects.toThrow(TarjetaNoEncontradaError);
  });
});
