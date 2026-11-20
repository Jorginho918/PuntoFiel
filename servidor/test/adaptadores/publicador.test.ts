import { describe, expect, it } from "vitest";
import { PublicadorEnMemoria } from "../../src/adaptadores/notificaciones/PublicadorEnMemoria";
import { type EventoDeDominio, PremioCanjeado, SelloAgregado } from "../../src/dominio/eventos";
import type { ObservadorDeEventos } from "../../src/puertos/salida/ObservadorDeEventos";
import { RegistroErroresEspia } from "../aplicacion/dobles";

const FECHA = new Date("2026-11-25T15:00:00Z");
const sello = () => new SelloAgregado("t1", "c1", 1, 1, FECHA);
const canje = () => new PremioCanjeado("t1", "c1", "Café gratis", 0, FECHA);

class Anotador<E extends EventoDeDominio> implements ObservadorDeEventos<E> {
  readonly recibidos: E[] = [];

  async manejar(evento: E): Promise<void> {
    this.recibidos.push(evento);
  }
}

class Roto implements ObservadorDeEventos<SelloAgregado> {
  async manejar(): Promise<void> {
    throw new Error("Google no responde");
  }
}

class Lento implements ObservadorDeEventos<SelloAgregado> {
  terminado = false;

  async manejar(): Promise<void> {
    await new Promise((resolver) => setTimeout(resolver, 20));
    this.terminado = true;
  }
}

function armar() {
  const registro = new RegistroErroresEspia();
  return { publicador: new PublicadorEnMemoria(registro), registro };
}

describe("PublicadorEnMemoria (Observer)", () => {
  it("publicar sin observadores no falla", async () => {
    await expect(armar().publicador.publicar(sello())).resolves.toBeUndefined();
  });

  it("entrega el evento solo a los observadores de su clase", async () => {
    const { publicador } = armar();
    const deSellos = new Anotador<SelloAgregado>();
    const deCanjes = new Anotador<PremioCanjeado>();
    publicador.suscribir(SelloAgregado, deSellos);
    publicador.suscribir(PremioCanjeado, deCanjes);

    const evento = sello();
    await publicador.publicar(evento);

    expect(deSellos.recibidos).toEqual([evento]);
    expect(deCanjes.recibidos).toEqual([]);
  });

  it("varios observadores reciben el mismo evento", async () => {
    const { publicador } = armar();
    const a = new Anotador<SelloAgregado>();
    const b = new Anotador<SelloAgregado>();
    publicador.suscribir(SelloAgregado, a);
    publicador.suscribir(SelloAgregado, b);

    await publicador.publicar(sello());

    expect(a.recibidos).toHaveLength(1);
    expect(b.recibidos).toHaveLength(1);
  });

  it("un observador que falla no tumba la publicación ni a los demás, y el error se registra", async () => {
    const { publicador, registro } = armar();
    const bueno = new Anotador<SelloAgregado>();
    publicador.suscribir(SelloAgregado, new Roto());
    publicador.suscribir(SelloAgregado, bueno);

    await expect(publicador.publicar(sello())).resolves.toBeUndefined();

    expect(bueno.recibidos).toHaveLength(1);
    expect(registro.errores).toHaveLength(1);
    expect(registro.errores[0]?.origen).toContain("Roto");
    expect(registro.errores[0]?.origen).toContain("SelloAgregado");
    expect(String(registro.errores[0]?.error)).toContain("Google no responde");
  });

  it("publicar espera a que terminen los observadores", async () => {
    const { publicador } = armar();
    const lento = new Lento();
    publicador.suscribir(SelloAgregado, lento);

    await publicador.publicar(sello());

    expect(lento.terminado).toBe(true);
  });

  it("OCP: un evento de otra clase usa los mismos mecanismos sin tocar el publicador", async () => {
    const { publicador } = armar();
    const deCanjes = new Anotador<PremioCanjeado>();
    publicador.suscribir(PremioCanjeado, deCanjes);
    await publicador.publicar(canje());
    expect(deCanjes.recibidos).toHaveLength(1);
  });
});
