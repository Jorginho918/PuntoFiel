import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { Cliente } from "../../src/dominio/Cliente";
import { ConflictoDeConcurrenciaError } from "../../src/dominio/errores";
import { EstadoActiva } from "../../src/dominio/EstadoActiva";
import { SelloNormal } from "../../src/dominio/SelloNormal";
import { Tarjeta } from "../../src/dominio/Tarjeta";
import type { RepositorioClientes } from "../../src/puertos/salida/RepositorioClientes";
import type { RepositorioTarjetas } from "../../src/puertos/salida/RepositorioTarjetas";

export interface Repositorios {
  readonly tarjetas: RepositorioTarjetas;
  readonly clientes: RepositorioClientes;
}

const normal = new SelloNormal();
const FECHA = new Date("2026-11-25T15:00:00Z");

async function nuevaTarjeta(r: Repositorios) {
  const sufijo = randomUUID();
  const cliente = new Cliente(`c-${sufijo}`, "Ana", "300", FECHA, "1990-11-25");
  await r.clientes.guardar(cliente);
  const tarjeta = Tarjeta.nueva(`t-${sufijo}`, cliente.id, `tok-${sufijo}`);
  await r.tarjetas.guardar(tarjeta);
  return { cliente, tarjeta };
}

/**
 * Mismas pruebas para cualquier adaptador de los puertos de repositorio: si
 * pasan con memoria y con Supabase, son intercambiables (Liskov).
 */
export function contratoRepositorios(nombre: string, crear: () => Promise<Repositorios>): void {
  describe(`contrato de repositorios: ${nombre}`, () => {
    let r: Repositorios;
    beforeAll(async () => {
      r = await crear();
    });

    describe("clientes", () => {
      it("guarda y recupera un cliente con su fecha de nacimiento", async () => {
        const { cliente } = await nuevaTarjeta(r);
        const leido = await r.clientes.buscarPorId(cliente.id);
        expect(leido).toMatchObject({ id: cliente.id, nombre: "Ana", telefono: "300", fechaNacimiento: "1990-11-25" });
        expect(leido?.fechaAutorizacion.getTime()).toBe(FECHA.getTime());
      });

      it("devuelve null si no existe", async () => {
        expect(await r.clientes.buscarPorId(`no-existe-${randomUUID()}`)).toBeNull();
      });
    });

    describe("tarjetas", () => {
      it("devuelve null si no existe (por id y por token)", async () => {
        expect(await r.tarjetas.buscarPorId(`no-${randomUUID()}`)).toBeNull();
        expect(await r.tarjetas.buscarPorToken(`no-${randomUUID()}`)).toBeNull();
      });

      it("se recupera por id y por token con sus sellos y estado", async () => {
        const { tarjeta } = await nuevaTarjeta(r);
        for (const leida of [await r.tarjetas.buscarPorId(tarjeta.id), await r.tarjetas.buscarPorToken(tarjeta.token)]) {
          expect(leida).toMatchObject({ id: tarjeta.id, clienteId: tarjeta.clienteId, token: tarjeta.token, sellos: 0 });
          expect(leida?.estado.nombre).toBe("activa");
        }
      });

      it("conserva sellos y estado PremioDisponible", async () => {
        const { tarjeta } = await nuevaTarjeta(r);
        const t = (await r.tarjetas.buscarPorId(tarjeta.id)) as Tarjeta;
        for (let i = 0; i < 11; i++) t.sellar(normal);
        await r.tarjetas.guardar(t);

        const leida = await r.tarjetas.buscarPorId(tarjeta.id);
        expect([leida?.sellos, leida?.estado.nombre]).toEqual([11, "premio_disponible"]);
      });

      it("una tarjeta bloqueada recuerda a qué estado vuelve", async () => {
        const { tarjeta } = await nuevaTarjeta(r);
        const t = (await r.tarjetas.buscarPorId(tarjeta.id)) as Tarjeta;
        for (let i = 0; i < 10; i++) t.sellar(normal);
        t.bloquear();
        await r.tarjetas.guardar(t);

        const leida = (await r.tarjetas.buscarPorId(tarjeta.id)) as Tarjeta;
        expect(leida.estado.nombre).toBe("bloqueada");
        leida.desbloquear();
        expect(leida.estado.nombre).toBe("premio_disponible");
      });

      it("devuelve copias: cambiar la leída no cambia lo guardado hasta guardar()", async () => {
        const { tarjeta } = await nuevaTarjeta(r);
        const leida = (await r.tarjetas.buscarPorId(tarjeta.id)) as Tarjeta;
        leida.sellar(normal);
        expect((await r.tarjetas.buscarPorId(tarjeta.id))?.sellos).toBe(0);
      });

      it("la misma instancia se puede guardar varias veces", async () => {
        const { tarjeta } = await nuevaTarjeta(r);
        const t = (await r.tarjetas.buscarPorId(tarjeta.id)) as Tarjeta;
        t.sellar(normal);
        await r.tarjetas.guardar(t);
        t.sellar(normal);
        await r.tarjetas.guardar(t);
        expect((await r.tarjetas.buscarPorId(tarjeta.id))?.sellos).toBe(2);
      });

      it("bloqueo optimista: si otro guardó antes, guardar lanza ConflictoDeConcurrenciaError", async () => {
        const { tarjeta } = await nuevaTarjeta(r);
        const a = (await r.tarjetas.buscarPorId(tarjeta.id)) as Tarjeta;
        const b = (await r.tarjetas.buscarPorId(tarjeta.id)) as Tarjeta;
        a.sellar(normal);
        await r.tarjetas.guardar(a);

        b.sellar(normal);
        await expect(r.tarjetas.guardar(b)).rejects.toThrow(ConflictoDeConcurrenciaError);
        expect((await r.tarjetas.buscarPorId(tarjeta.id))?.sellos).toBe(1);
      });

      it("una tarjeta nueva con un id ya existente sobrescribe (sirve para sembrar datos)", async () => {
        const { tarjeta } = await nuevaTarjeta(r);
        await r.tarjetas.guardar(new Tarjeta(tarjeta.id, tarjeta.clienteId, tarjeta.token, 9, new EstadoActiva()));
        expect((await r.tarjetas.buscarPorId(tarjeta.id))?.sellos).toBe(9);
      });
    });
  });
}
