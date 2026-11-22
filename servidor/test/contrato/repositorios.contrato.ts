import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { Canje } from "../../src/dominio/Canje";
import { Cliente } from "../../src/dominio/Cliente";
import { ConflictoDeConcurrenciaError } from "../../src/dominio/errores";
import { EstadoActiva } from "../../src/dominio/EstadoActiva";
import { EstadoPremioDisponible } from "../../src/dominio/EstadoPremioDisponible";
import { MovimientoSello } from "../../src/dominio/MovimientoSello";
import { SelloNormal } from "../../src/dominio/SelloNormal";
import { Tarjeta } from "../../src/dominio/Tarjeta";
import type { ConsultaResumen } from "../../src/puertos/salida/ConsultaResumen";
import type { RepositorioCanjes } from "../../src/puertos/salida/RepositorioCanjes";
import type { RepositorioClientes } from "../../src/puertos/salida/RepositorioClientes";
import type { RepositorioCodigosUsados } from "../../src/puertos/salida/RepositorioCodigosUsados";
import type { RepositorioMovimientos } from "../../src/puertos/salida/RepositorioMovimientos";
import type { RepositorioTarjetas } from "../../src/puertos/salida/RepositorioTarjetas";
import type { RepositorioTarjetasDigitales } from "../../src/puertos/salida/RepositorioTarjetasDigitales";

export interface Repositorios {
  readonly tarjetas: RepositorioTarjetas;
  readonly clientes: RepositorioClientes;
  readonly movimientos: RepositorioMovimientos;
  readonly canjes: RepositorioCanjes;
  readonly digitales: RepositorioTarjetasDigitales;
  readonly usados: RepositorioCodigosUsados;
  readonly resumen: ConsultaResumen;
}

const normal = new SelloNormal();
const FECHA = new Date("2026-11-25T15:00:00Z");
const enMinutos = (m: number) => new Date(FECHA.getTime() + m * 60_000);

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

      it("un cliente sin fecha de nacimiento se recupera sin ella", async () => {
        const id = `c-${randomUUID()}`;
        await r.clientes.guardar(new Cliente(id, "Luis", "301", FECHA));
        expect((await r.clientes.buscarPorId(id))?.fechaNacimiento).toBeUndefined();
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

    describe("movimientos", () => {
      it("lista solo los de la tarjeta pedida, del más antiguo al más reciente", async () => {
        const a = await nuevaTarjeta(r);
        const b = await nuevaTarjeta(r);
        await r.movimientos.guardar(new MovimientoSello(`m-${randomUUID()}`, a.tarjeta.id, 1, enMinutos(0), "qr_dinamico"));
        await r.movimientos.guardar(new MovimientoSello(`m-${randomUUID()}`, b.tarjeta.id, 1, enMinutos(5), "qr_dinamico"));
        await r.movimientos.guardar(new MovimientoSello(`m-${randomUUID()}`, a.tarjeta.id, 2, enMinutos(20), "qr_dinamico"));

        const de1 = await r.movimientos.listarPorTarjeta(a.tarjeta.id);
        expect(de1.map((m) => m.cantidad)).toEqual([1, 2]);
        expect(de1[0]).toMatchObject({ tarjetaId: a.tarjeta.id, origen: "qr_dinamico" });
        expect(de1[1]?.fecha.getTime()).toBe(enMinutos(20).getTime());
      });

      it("una tarjeta sin movimientos devuelve una lista vacía", async () => {
        const { tarjeta } = await nuevaTarjeta(r);
        expect(await r.movimientos.listarPorTarjeta(tarjeta.id)).toEqual([]);
      });
    });

    describe("canjes", () => {
      it("guarda un canje", async () => {
        const { tarjeta } = await nuevaTarjeta(r);
        await expect(r.canjes.guardar(new Canje(`k-${randomUUID()}`, tarjeta.id, "Café gratis", FECHA))).resolves.toBeUndefined();
      });
    });

    describe("tarjetas digitales", () => {
      it("recuerda el tipo, lo puede cambiar y devuelve null si no hay", async () => {
        const { tarjeta } = await nuevaTarjeta(r);
        expect(await r.digitales.buscarTipo(tarjeta.id)).toBeNull();
        await r.digitales.guardar(tarjeta.id, "pwa");
        expect(await r.digitales.buscarTipo(tarjeta.id)).toBe("pwa");
        await r.digitales.guardar(tarjeta.id, "google_wallet");
        expect(await r.digitales.buscarTipo(tarjeta.id)).toBe("google_wallet");
      });
    });

    describe("resumen del panel", () => {
      // Ventana de un día en 2031: nada más la usa. Los totales globales se comparan por diferencias.
      const DESDE = new Date("2031-03-10T05:00:00Z");
      const HASTA = new Date("2031-03-11T05:00:00Z");
      const dentro = (minutos: number) => new Date(DESDE.getTime() + (60 + minutos) * 60_000);
      const FUERA = new Date(DESDE.getTime() - 3_600_000);

      async function nuevoCliente(autorizado: Date, nombre = "Ana") {
        const cliente = new Cliente(`c-${randomUUID()}`, nombre, "300", autorizado);
        await r.clientes.guardar(cliente);
        return cliente;
      }

      it("cuenta los clientes totales y los inscritos en el periodo", async () => {
        const antes = await r.resumen.resumen(DESDE, HASTA);
        await nuevoCliente(dentro(0));
        await nuevoCliente(FUERA);
        const despues = await r.resumen.resumen(DESDE, HASTA);
        expect(despues.clientesTotales - antes.clientesTotales).toBe(2);
        expect(despues.clientesNuevos - antes.clientesNuevos).toBe(1);
      });

      it("suma los sellos y cuenta las visitas solo del periodo (inicio incluido, fin excluido)", async () => {
        const { tarjeta } = await nuevaTarjeta(r);
        const antes = await r.resumen.resumen(DESDE, HASTA);
        const movimiento = (cantidad: number, fecha: Date) =>
          r.movimientos.guardar(new MovimientoSello(`m-${randomUUID()}`, tarjeta.id, cantidad, fecha, "qr_dinamico"));
        await movimiento(1, DESDE); // justo al inicio: cuenta
        await movimiento(2, dentro(30));
        await movimiento(4, HASTA); // justo al fin: no cuenta
        await movimiento(8, FUERA);
        const despues = await r.resumen.resumen(DESDE, HASTA);
        expect(despues.sellosSumados - antes.sellosSumados).toBe(3);
        expect(despues.visitas - antes.visitas).toBe(2);
      });

      it("cuenta los canjes del periodo y los totales", async () => {
        const { tarjeta } = await nuevaTarjeta(r);
        const antes = await r.resumen.resumen(DESDE, HASTA);
        await r.canjes.guardar(new Canje(`k-${randomUUID()}`, tarjeta.id, "Café gratis", dentro(5)));
        await r.canjes.guardar(new Canje(`k-${randomUUID()}`, tarjeta.id, "Café gratis", FUERA));
        const despues = await r.resumen.resumen(DESDE, HASTA);
        expect(despues.canjes - antes.canjes).toBe(1);
        expect(despues.canjesTotales - antes.canjesTotales).toBe(2);
      });

      it("cuenta las tarjetas con premio pendiente", async () => {
        const { tarjeta } = await nuevaTarjeta(r);
        const antes = await r.resumen.resumen(DESDE, HASTA);
        await r.tarjetas.guardar(
          new Tarjeta(tarjeta.id, tarjeta.clienteId, tarjeta.token, 10, new EstadoPremioDisponible()),
        );
        const despues = await r.resumen.resumen(DESDE, HASTA);
        expect(despues.premiosPendientes - antes.premiosPendientes).toBe(1);
      });

      it("el canje más reciente aparece primero, con el nombre del cliente", async () => {
        const nombre = `Cliente ${randomUUID().slice(0, 8)}`;
        const cliente = await nuevoCliente(FUERA, nombre);
        const tarjeta = Tarjeta.nueva(`t-${randomUUID()}`, cliente.id, `tok-${randomUUID()}`);
        await r.tarjetas.guardar(tarjeta);
        // Muy en el futuro: es el más reciente de cualquier ejecución anterior.
        const fecha = new Date(Date.now() + 10 * 365 * 86_400_000);
        await r.canjes.guardar(new Canje(`k-${randomUUID()}`, tarjeta.id, "Café gratis", fecha));

        const { ultimosCanjes } = await r.resumen.resumen(DESDE, HASTA);
        expect(ultimosCanjes.length).toBeLessThanOrEqual(10);
        expect(ultimosCanjes[0]).toMatchObject({ nombreCliente: nombre, recompensa: "Café gratis" });
        expect(ultimosCanjes[0]?.fecha.getTime()).toBe(fecha.getTime());
      });
    });

    describe("códigos usados", () => {
      it("marcarUsado devuelve true la primera vez y false las siguientes", async () => {
        const id = `codigo-${randomUUID()}`;
        const vence = new Date(Date.now() + 60_000);
        expect(await r.usados.marcarUsado(id, vence)).toBe(true);
        expect(await r.usados.marcarUsado(id, vence)).toBe(false);
        expect(await r.usados.marcarUsado(`otro-${randomUUID()}`, vence)).toBe(true);
      });

      it("de dos intentos simultáneos con el mismo código, solo uno gana", async () => {
        const id = `codigo-${randomUUID()}`;
        const vence = new Date(Date.now() + 60_000);
        const resultados = await Promise.all([r.usados.marcarUsado(id, vence), r.usados.marcarUsado(id, vence)]);
        expect(resultados.filter(Boolean)).toHaveLength(1);
      });
    });
  });
}
