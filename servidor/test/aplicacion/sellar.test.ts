import { describe, expect, it } from "vitest";
import { MemoriaRepositorioClientes } from "../../src/adaptadores/persistencia/MemoriaRepositorioClientes";
import { MemoriaRepositorioMovimientos } from "../../src/adaptadores/persistencia/MemoriaRepositorioMovimientos";
import { MemoriaRepositorioTarjetas } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetas";
import { RelojFijo } from "../../src/adaptadores/reloj/RelojFijo";
import { SellarTarjeta } from "../../src/aplicacion/SellarTarjeta";
import { Cliente } from "../../src/dominio/Cliente";
import { DobleSello } from "../../src/dominio/DobleSello";
import {
  ClienteNoEncontradoError,
  CodigoInvalidoError,
  FueraDeHorarioError,
  LimiteDiarioError,
  SelloDemasiadoProntoError,
  TarjetaBloqueadaError,
  TarjetaNoEncontradaError,
} from "../../src/dominio/errores";
import { EstadoActiva } from "../../src/dominio/EstadoActiva";
import { EstadoPremioDisponible } from "../../src/dominio/EstadoPremioDisponible";
import { PremioDisponible, SelloAgregado } from "../../src/dominio/eventos";
import { PoliticaAntitrampa } from "../../src/dominio/PoliticaAntitrampa";
import { SelectorDeRegla } from "../../src/dominio/SelectorDeRegla";
import { SelloCumpleanos } from "../../src/dominio/SelloCumpleanos";
import { SelloNormal } from "../../src/dominio/SelloNormal";
import { Tarjeta } from "../../src/dominio/Tarjeta";
import type { EstadoTarjeta } from "../../src/dominio/EstadoTarjeta";
import type { PublicadorEventos } from "../../src/puertos/salida/PublicadorEventos";
import { GeneradorSecuencial, LectorFalso, PublicadorEspia, RegistroErroresEspia } from "./dobles";

const MIERCOLES_10AM = new Date("2026-11-25T15:00:00Z");
const MARTES_10AM = new Date("2026-11-24T15:00:00Z");
const MARTES = 2;

interface Opciones {
  fecha?: Date;
  fechaNacimiento?: string;
  sellos?: number;
  estado?: EstadoTarjeta;
}

async function armar(o: Opciones = {}) {
  const tarjetas = new MemoriaRepositorioTarjetas();
  const clientes = new MemoriaRepositorioClientes();
  const movimientos = new MemoriaRepositorioMovimientos();
  const publicador = new PublicadorEspia();
  const reloj = new RelojFijo(o.fecha ?? MIERCOLES_10AM);
  const lector = new LectorFalso(["QR-OK", "QR-2", "QR-3", "QR-4"]);

  await clientes.guardar(new Cliente("c1", "Ana", "300", MIERCOLES_10AM, o.fechaNacimiento));
  await tarjetas.guardar(
    new Tarjeta("t1", "c1", "tk", o.sellos ?? 0, o.estado ?? new EstadoActiva()),
  );

  const caso = new SellarTarjeta({
    lector,
    tarjetas,
    clientes,
    movimientos,
    selector: new SelectorDeRegla(new SelloNormal(), [new DobleSello(MARTES), new SelloCumpleanos()]),
    politica: new PoliticaAntitrampa({
      minutosEntreSellos: 10,
      maxSellosPorDia: 3,
      horaApertura: 8,
      horaCierre: 20,
    }),
    reloj,
    publicador,
    generador: new GeneradorSecuencial(),
    registro: new RegistroErroresEspia(),
  });
  return { caso, tarjetas, movimientos, publicador, reloj, lector };
}

const entrada = { token: "tk", codigo: "QR-OK" };

describe("SellarTarjeta: reglas de sellos (Strategy)", () => {
  it("un día normal suma 1 sello", async () => {
    const { caso, tarjetas } = await armar();
    const r = await caso.ejecutar(entrada);
    expect(r).toEqual({ tarjetaId: "t1", cantidadSumada: 1, sellos: 1, estado: "activa" });
    expect((await tarjetas.buscarPorId("t1"))?.sellos).toBe(1);
  });

  it("el martes suma 2 sellos", async () => {
    const { caso } = await armar({ fecha: MARTES_10AM });
    expect((await caso.ejecutar(entrada)).cantidadSumada).toBe(2);
  });

  it("en el cumpleaños del cliente suma 3 sellos", async () => {
    const { caso } = await armar({ fechaNacimiento: "1990-11-25" });
    expect((await caso.ejecutar(entrada)).cantidadSumada).toBe(3);
  });

  it("martes y cumpleaños a la vez: gana la que da más sellos", async () => {
    const { caso } = await armar({ fecha: MARTES_10AM, fechaNacimiento: "1990-11-24" });
    expect((await caso.ejecutar(entrada)).cantidadSumada).toBe(3);
  });
});

describe("SellarTarjeta: efectos", () => {
  it("guarda un movimiento con cantidad, fecha y origen", async () => {
    const { caso, movimientos } = await armar();
    await caso.ejecutar(entrada);
    const guardados = await movimientos.listarPorTarjeta("t1");
    expect(guardados).toHaveLength(1);
    expect(guardados[0]).toMatchObject({ tarjetaId: "t1", cantidad: 1, fecha: MIERCOLES_10AM, origen: "qr_dinamico" });
  });

  it("publica SelloAgregado con los datos del sello", async () => {
    const { caso, publicador } = await armar();
    await caso.ejecutar(entrada);
    expect(publicador.publicados).toHaveLength(1);
    const evento = publicador.publicados[0];
    expect(evento).toBeInstanceOf(SelloAgregado);
    expect(evento).toMatchObject({
      tarjetaId: "t1",
      clienteId: "c1",
      cantidad: 1,
      sellosTotales: 1,
      ocurridoEn: MIERCOLES_10AM,
    });
  });

  it("al llegar a 10 pasa a PremioDisponible y publica también PremioDisponible", async () => {
    const { caso, publicador } = await armar({ sellos: 9 });
    const r = await caso.ejecutar(entrada);
    expect(r.estado).toBe("premio_disponible");
    expect(publicador.publicados.map((e) => e.constructor)).toEqual([SelloAgregado, PremioDisponible]);
  });

  it("si ya tenía premio disponible, sellar no vuelve a publicar PremioDisponible", async () => {
    const { caso, publicador } = await armar({ sellos: 10, estado: new EstadoPremioDisponible() });
    const r = await caso.ejecutar(entrada);
    expect(r.sellos).toBe(11);
    expect(publicador.publicados.map((e) => e.constructor)).toEqual([SelloAgregado]);
  });
});

describe("SellarTarjeta: errores (no dejan nada a medias)", () => {
  async function nadaCambio(ctx: Awaited<ReturnType<typeof armar>>, sellos = 0) {
    expect((await ctx.tarjetas.buscarPorId("t1"))?.sellos).toBe(sellos);
    expect(await ctx.movimientos.listarPorTarjeta("t1")).toHaveLength(0);
    expect(ctx.publicador.publicados).toHaveLength(0);
  }

  it("código inválido", async () => {
    const ctx = await armar();
    await expect(ctx.caso.ejecutar({ token: "tk", codigo: "FALSO" })).rejects.toThrow(CodigoInvalidoError);
    await nadaCambio(ctx);
  });

  it("tarjeta inexistente", async () => {
    const { caso } = await armar();
    await expect(caso.ejecutar({ token: "nada", codigo: "QR-OK" })).rejects.toThrow(TarjetaNoEncontradaError);
  });

  it("cliente inexistente", async () => {
    const ctx = await armar();
    await ctx.tarjetas.guardar(new Tarjeta("t2", "huerfano", "tk2", 0, new EstadoActiva()));
    await expect(ctx.caso.ejecutar({ token: "tk2", codigo: "QR-OK" })).rejects.toThrow(ClienteNoEncontradoError);
  });

  it("tarjeta bloqueada", async () => {
    const ctx = await armar({ sellos: 3, estado: new EstadoActiva().bloquear() });
    await expect(ctx.caso.ejecutar(entrada)).rejects.toThrow(TarjetaBloqueadaError);
    await nadaCambio(ctx, 3);
  });

  it("fuera del horario de atención", async () => {
    const ctx = await armar({ fecha: new Date("2026-11-26T04:00:00Z") }); // 23:00 en Colombia
    await expect(ctx.caso.ejecutar(entrada)).rejects.toThrow(FueraDeHorarioError);
    await nadaCambio(ctx);
  });
});

describe("SellarTarjeta: el código de uso único solo se gasta si el sello es válido", () => {
  it("un sello exitoso gasta el código", async () => {
    const { caso, lector } = await armar();
    await caso.ejecutar(entrada);
    expect(lector.fueConsumido("QR-OK")).toBe(true);
  });

  it("una tarjeta bloqueada no gasta el código", async () => {
    const { caso, lector } = await armar({ estado: new EstadoActiva().bloquear() });
    await expect(caso.ejecutar(entrada)).rejects.toThrow(TarjetaBloqueadaError);
    expect(lector.fueConsumido("QR-OK")).toBe(false);
  });

  it("un rechazo antitrampa no gasta el código", async () => {
    const { caso, reloj, lector } = await armar();
    await caso.ejecutar(entrada);
    reloj.avanzarMinutos(5);
    await expect(caso.ejecutar({ token: "tk", codigo: "QR-2" })).rejects.toThrow(SelloDemasiadoProntoError);
    expect(lector.fueConsumido("QR-2")).toBe(false);
  });

  it("el mismo código no sirve para dos tarjetas distintas", async () => {
    const ctx = await armar();
    await ctx.tarjetas.guardar(new Tarjeta("t2", "c1", "tk2", 0, new EstadoActiva()));
    await ctx.caso.ejecutar(entrada);

    await expect(ctx.caso.ejecutar({ token: "tk2", codigo: "QR-OK" })).rejects.toThrow(CodigoInvalidoError);
    expect((await ctx.tarjetas.buscarPorId("t2"))?.sellos).toBe(0);
  });
});

describe("SellarTarjeta: antitrampa", () => {
  it("un segundo sello a los 5 minutos se rechaza y no cambia nada", async () => {
    const ctx = await armar();
    await ctx.caso.ejecutar(entrada);
    ctx.reloj.avanzarMinutos(5);

    await expect(ctx.caso.ejecutar(entrada)).rejects.toThrow(SelloDemasiadoProntoError);

    expect((await ctx.tarjetas.buscarPorId("t1"))?.sellos).toBe(1);
    expect(await ctx.movimientos.listarPorTarjeta("t1")).toHaveLength(1);
    expect(ctx.publicador.publicados).toHaveLength(1);
  });

  it("pasados 11 minutos sí deja sellar de nuevo", async () => {
    const ctx = await armar();
    await ctx.caso.ejecutar(entrada);
    ctx.reloj.avanzarMinutos(11);
    expect((await ctx.caso.ejecutar({ token: "tk", codigo: "QR-2" })).sellos).toBe(2);
  });

  it("el cuarto sello del día se rechaza (cada sello usa un código nuevo)", async () => {
    const ctx = await armar();
    for (const codigo of ["QR-OK", "QR-2", "QR-3"]) {
      await ctx.caso.ejecutar({ token: "tk", codigo });
      ctx.reloj.avanzarMinutos(11);
    }
    await expect(ctx.caso.ejecutar({ token: "tk", codigo: "QR-4" })).rejects.toThrow(LimiteDiarioError);
    expect((await ctx.tarjetas.buscarPorId("t1"))?.sellos).toBe(3);
  });
});

describe("SellarTarjeta: rapidez (no deja al cliente esperando de más)", () => {
  /** Si el cliente se pidiera ANTES que los movimientos, esta espera nunca terminaría: la prueba lo detecta. */
  class ClientesQueEsperanALosMovimientos extends MemoriaRepositorioClientes {
    constructor(private readonly movimientosPedidos: Promise<void>) {
      super();
    }
    override async buscarPorId(id: string) {
      await this.movimientosPedidos;
      return super.buscarPorId(id);
    }
  }
  class MovimientosQueAvisan extends MemoriaRepositorioMovimientos {
    constructor(private readonly avisar: () => void) {
      super();
    }
    override async listarPorTarjeta(tarjetaId: string) {
      this.avisar();
      return super.listarPorTarjeta(tarjetaId);
    }
  }
  class PublicadorQueNuncaTermina implements PublicadorEventos {
    readonly entregados: unknown[] = [];
    publicar(evento: unknown): Promise<void> {
      this.entregados.push(evento);
      return new Promise<void>(() => {});
    }
  }
  class PublicadorQueFalla implements PublicadorEventos {
    async publicar(): Promise<void> {
      throw new Error("el observador se cayó");
    }
  }

  async function armarCaso(o: { clientes?: MemoriaRepositorioClientes; movimientos?: MemoriaRepositorioMovimientos; publicador: PublicadorEventos }) {
    const clientes = o.clientes ?? new MemoriaRepositorioClientes();
    const movimientos = o.movimientos ?? new MemoriaRepositorioMovimientos();
    const tarjetas = new MemoriaRepositorioTarjetas();
    const registro = new RegistroErroresEspia();
    await clientes.guardar(new Cliente("c1", "Ana", "300", MIERCOLES_10AM));
    await tarjetas.guardar(new Tarjeta("t1", "c1", "tk", 0, new EstadoActiva()));
    const caso = new SellarTarjeta({
      lector: new LectorFalso(["QR-OK"]),
      tarjetas,
      clientes,
      movimientos,
      selector: new SelectorDeRegla(new SelloNormal(), []),
      politica: new PoliticaAntitrampa({ minutosEntreSellos: 10, maxSellosPorDia: 3, horaApertura: 8, horaCierre: 20 }),
      reloj: new RelojFijo(MIERCOLES_10AM),
      publicador: o.publicador,
      generador: new GeneradorSecuencial(),
      registro,
    });
    return { caso, tarjetas, movimientos, registro };
  }

  it("pide el cliente y los movimientos a la vez, no uno detrás del otro", async () => {
    let avisar!: () => void;
    const movimientosPedidos = new Promise<void>((resolver) => (avisar = resolver));
    const { caso } = await armarCaso({
      clientes: new ClientesQueEsperanALosMovimientos(movimientosPedidos),
      movimientos: new MovimientosQueAvisan(avisar),
      publicador: new PublicadorEspia(),
    });
    expect((await caso.ejecutar(entrada)).sellos).toBe(1);
  }, 1000);

  it("no espera a los observadores: responde aunque uno tarde una eternidad, y les entrega el evento", async () => {
    const publicador = new PublicadorQueNuncaTermina();
    const { caso, tarjetas, movimientos } = await armarCaso({ publicador });
    const r = await caso.ejecutar(entrada);
    expect(r.sellos).toBe(1);
    expect((await tarjetas.buscarPorId("t1"))?.sellos).toBe(1);
    expect(await movimientos.listarPorTarjeta("t1")).toHaveLength(1);
    expect(publicador.entregados).toHaveLength(1);
  }, 1000);

  it("si un observador falla, el sello igual queda guardado y el error se registra", async () => {
    const { caso, tarjetas, registro } = await armarCaso({ publicador: new PublicadorQueFalla() });
    await expect(caso.ejecutar(entrada)).resolves.toMatchObject({ sellos: 1 });
    await new Promise((resolver) => setTimeout(resolver, 0));
    expect((await tarjetas.buscarPorId("t1"))?.sellos).toBe(1);
    expect(registro.errores).toHaveLength(1);
    expect(registro.errores[0]?.origen).toContain("SelloAgregado");
  });
});
