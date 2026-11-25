import { afterEach, describe, expect, it } from "vitest";
import { EstadoActiva } from "../../src/dominio/EstadoActiva";
import { EstadoPremioDisponible } from "../../src/dominio/EstadoPremioDisponible";
import { Tarjeta } from "../../src/dominio/Tarjeta";
import { crearApp, type CasosDeUso } from "../../src/adaptadores/http/crearApp";
import { RegistroErroresEspia } from "../aplicacion/dobles";
import { CLAVE_CAJA, montarApi, ORIGEN_PERMITIDO } from "./montarApi";

type Api = Awaited<ReturnType<typeof montarApi>>;
let api: Api;

afterEach(async () => {
  await api?.cerrar();
});

const persona = { nombre: "Ana", telefono: "3001234567", autorizaDatos: true };
const conClave = { "x-clave-caja": CLAVE_CAJA };

async function inscribir(a: Api) {
  const r = await a.llamar("POST", "/clientes", persona);
  return r.cuerpo as { clienteId: string; tarjetaId: string; token: string };
}

async function nuevoCodigo(a: Api): Promise<string> {
  return (await a.llamar("GET", "/caja/qr", undefined, conClave)).cuerpo.codigo;
}

describe("salud y rutas desconocidas", () => {
  it("GET /salud responde ok", async () => {
    api = await montarApi();
    const r = await api.llamar("GET", "/salud");
    expect([r.estado, r.cuerpo]).toEqual([200, { estado: "ok" }]);
  });

  it("una ruta que no existe devuelve 404 en JSON", async () => {
    api = await montarApi();
    const r = await api.llamar("GET", "/nada");
    expect(r.estado).toBe(404);
    expect(r.cuerpo.error.tipo).toBe("RutaNoEncontradaError");
  });
});

describe("POST /clientes", () => {
  it("crea el cliente y su tarjeta (201) con la tarjeta digital", async () => {
    api = await montarApi();
    const r = await api.llamar("POST", "/clientes", persona);
    expect(r.estado).toBe(201);
    expect(r.cuerpo).toMatchObject({ tarjetaDigital: { tipo: "pwa" } });
    expect(typeof r.cuerpo.token).toBe("string");
  });

  it("sin autorización de datos devuelve 400", async () => {
    api = await montarApi();
    const r = await api.llamar("POST", "/clientes", { ...persona, autorizaDatos: false });
    expect([r.estado, r.cuerpo.error.tipo]).toEqual([400, "AutorizacionRequeridaError"]);
  });

  it("con datos inválidos de dominio (nombre vacío) devuelve 400", async () => {
    api = await montarApi();
    const r = await api.llamar("POST", "/clientes", { ...persona, nombre: "  " });
    expect([r.estado, r.cuerpo.error.tipo]).toEqual([400, "DatosClienteInvalidosError"]);
  });

  it("si falta un campo devuelve 400 SolicitudInvalidaError", async () => {
    api = await montarApi();
    const r = await api.llamar("POST", "/clientes", { telefono: "300", autorizaDatos: true });
    expect([r.estado, r.cuerpo.error.tipo]).toEqual([400, "SolicitudInvalidaError"]);
  });

  it("si un campo tiene el tipo equivocado devuelve 400", async () => {
    api = await montarApi();
    const r = await api.llamar("POST", "/clientes", { ...persona, autorizaDatos: "si" });
    expect(r.estado).toBe(400);
  });

  it("JSON mal formado devuelve 400", async () => {
    api = await montarApi();
    const r = await api.llamar("POST", "/clientes", "{esto no es json");
    expect(r.estado).toBe(400);
  });
});

describe("GET /caja/qr (solo la caja)", () => {
  it("sin clave devuelve 401", async () => {
    api = await montarApi();
    const r = await api.llamar("GET", "/caja/qr");
    expect([r.estado, r.cuerpo.error.tipo]).toEqual([401, "NoAutorizadoError"]);
  });

  it("con clave incorrecta devuelve 401", async () => {
    api = await montarApi();
    const r = await api.llamar("GET", "/caja/qr", undefined, { "x-clave-caja": "otra-clave-1234" });
    expect(r.estado).toBe(401);
  });

  it("con la clave devuelve un código que vence, sin guardarse en caché", async () => {
    api = await montarApi();
    const r = await api.llamar("GET", "/caja/qr", undefined, conClave);
    expect(r.estado).toBe(200);
    expect(r.cuerpo.codigo.startsWith("v1.")).toBe(true);
    expect(new Date(r.cuerpo.venceEn).getTime()).toBe(new Date("2026-11-25T15:00:30Z").getTime());
    expect(r.encabezados.get("cache-control")).toBe("no-store");
  });
});

describe("POST /sellos", () => {
  it("suma el sello y la tarjeta lo refleja en GET /tarjetas/:token", async () => {
    api = await montarApi();
    const { token } = await inscribir(api);

    const sello = await api.llamar("POST", "/sellos", { token, codigo: await nuevoCodigo(api) });
    expect([sello.estado, sello.cuerpo.sellos, sello.cuerpo.estado]).toEqual([200, 1, "activa"]);

    const tarjeta = await api.llamar("GET", `/tarjetas/${token}`);
    expect(tarjeta.estado).toBe(200);
    expect(tarjeta.cuerpo).toMatchObject({
      sellos: 1,
      estado: "activa",
      sellosParaPremio: 10,
      nombreCliente: "Ana",
      recompensa: "Café gratis",
    });
    expect(tarjeta.cuerpo.historial).toHaveLength(1);
  });

  it("un código ya usado por otra tarjeta devuelve 400", async () => {
    api = await montarApi();
    const a = await inscribir(api);
    const b = await inscribir(api);
    const codigo = await nuevoCodigo(api);

    expect((await api.llamar("POST", "/sellos", { token: a.token, codigo })).estado).toBe(200);
    const segundo = await api.llamar("POST", "/sellos", { token: b.token, codigo });
    expect([segundo.estado, segundo.cuerpo.error.tipo]).toEqual([400, "CodigoInvalidoError"]);
  });

  it("un código que venció devuelve 400", async () => {
    api = await montarApi();
    const { token } = await inscribir(api);
    const codigo = await nuevoCodigo(api);
    api.reloj.avanzarMinutos(1);
    const r = await api.llamar("POST", "/sellos", { token, codigo });
    expect([r.estado, r.cuerpo.error.tipo]).toEqual([400, "CodigoInvalidoError"]);
  });

  it("con un token que no existe devuelve 404 sin repetir el token", async () => {
    api = await montarApi();
    const r = await api.llamar("POST", "/sellos", { token: "token-secreto-ajeno", codigo: await nuevoCodigo(api) });
    expect([r.estado, r.cuerpo.error.tipo]).toEqual([404, "TarjetaNoEncontradaError"]);
    expect(JSON.stringify(r.cuerpo)).not.toContain("token-secreto-ajeno");
  });

  it("un segundo sello inmediato devuelve 429 (antitrampa)", async () => {
    api = await montarApi();
    const { token } = await inscribir(api);
    await api.llamar("POST", "/sellos", { token, codigo: await nuevoCodigo(api) });
    const r = await api.llamar("POST", "/sellos", { token, codigo: await nuevoCodigo(api) });
    expect([r.estado, r.cuerpo.error.tipo]).toEqual([429, "SelloDemasiadoProntoError"]);
  });

  it("una tarjeta bloqueada devuelve 403", async () => {
    api = await montarApi();
    const { tarjetaId, clienteId, token } = await inscribir(api);
    await api.tarjetas.guardar(new Tarjeta(tarjetaId, clienteId, token, 3, new EstadoActiva().bloquear()));
    const r = await api.llamar("POST", "/sellos", { token, codigo: await nuevoCodigo(api) });
    expect([r.estado, r.cuerpo.error.tipo]).toEqual([403, "TarjetaBloqueadaError"]);
  });

  it("sin cuerpo devuelve 400", async () => {
    api = await montarApi();
    const r = await api.llamar("POST", "/sellos");
    expect(r.estado).toBe(400);
  });
});

describe("GET /tarjetas/:token", () => {
  it("con un token desconocido devuelve 404", async () => {
    api = await montarApi();
    const r = await api.llamar("GET", "/tarjetas/desconocido");
    expect([r.estado, r.cuerpo.error.tipo]).toEqual([404, "TarjetaNoEncontradaError"]);
  });
});

describe("POST /canjes (solo la caja)", () => {
  it("sin clave devuelve 401", async () => {
    api = await montarApi();
    const { token } = await inscribir(api);
    const r = await api.llamar("POST", "/canjes", { token });
    expect(r.estado).toBe(401);
  });

  it("con premio disponible entrega la recompensa", async () => {
    api = await montarApi();
    const { tarjetaId, clienteId, token } = await inscribir(api);
    await api.tarjetas.guardar(new Tarjeta(tarjetaId, clienteId, token, 12, new EstadoPremioDisponible()));

    const r = await api.llamar("POST", "/canjes", { token }, conClave);
    expect(r.estado).toBe(200);
    expect(r.cuerpo).toMatchObject({ recompensa: "Café gratis", sellosRestantes: 2, estado: "activa" });
  });

  it("sin premio disponible devuelve 409", async () => {
    api = await montarApi();
    const { token } = await inscribir(api);
    const r = await api.llamar("POST", "/canjes", { token }, conClave);
    expect([r.estado, r.cuerpo.error.tipo]).toEqual([409, "PremioNoDisponibleError"]);
  });
});

describe("GET /panel/resumen (con la clave de la caja)", () => {
  it("sin clave devuelve 401", async () => {
    api = await montarApi();
    const r = await api.llamar("GET", "/panel/resumen");
    expect([r.estado, r.cuerpo.error.tipo]).toEqual([401, "NoAutorizadoError"]);
  });

  it("la clave del dueño de antes ya no existe: X-Clave-Dueno no abre el panel", async () => {
    api = await montarApi();
    const r = await api.llamar("GET", "/panel/resumen", undefined, { "x-clave-dueno": "una-clave-cualquiera-1234" });
    expect(r.estado).toBe(401);
  });

  it("con la clave de la caja devuelve el resumen, sin guardarse en caché", async () => {
    api = await montarApi();
    const r = await api.llamar("GET", "/panel/resumen", undefined, conClave);
    expect(r.estado).toBe(200);
    expect(r.encabezados.get("cache-control")).toBe("no-store");
    expect(r.cuerpo).toEqual({
      fecha: "2026-11-25",
      clientes: { totales: 0, nuevosHoy: 0 },
      hoy: { sellos: 0, visitas: 0, canjes: 0 },
      canjesTotales: 0,
      premiosPendientes: 0,
      ultimosCanjes: [],
    });
  });

  it("refleja lo que pasó de verdad: una inscripción, un sello y un canje", async () => {
    api = await montarApi();
    const { tarjetaId, clienteId, token } = await inscribir(api);
    await api.llamar("POST", "/sellos", { token, codigo: await nuevoCodigo(api) });
    await api.tarjetas.guardar(new Tarjeta(tarjetaId, clienteId, token, 10, new EstadoPremioDisponible()));

    const antes = (await api.llamar("GET", "/panel/resumen", undefined, conClave)).cuerpo;
    expect(antes).toMatchObject({
      clientes: { totales: 1, nuevosHoy: 1 },
      hoy: { sellos: 1, visitas: 1, canjes: 0 },
      premiosPendientes: 1,
    });

    await api.llamar("POST", "/canjes", { token }, conClave);
    const despues = (await api.llamar("GET", "/panel/resumen", undefined, conClave)).cuerpo;
    expect(despues).toMatchObject({ hoy: { canjes: 1 }, canjesTotales: 1, premiosPendientes: 0 });
    expect(despues.ultimosCanjes).toEqual([
      { nombreCliente: "Ana", recompensa: "Café gratis", fecha: "2026-11-25T15:00:00.000Z" },
    ]);
  });
});

describe("GET /panel/estadisticas (con la clave de la caja)", () => {
  it("sin clave devuelve 401", async () => {
    api = await montarApi();
    expect((await api.llamar("GET", "/panel/estadisticas")).estado).toBe(401);
  });

  it("con la clave de la caja devuelve los 7 días y no se guarda en caché", async () => {
    api = await montarApi();
    const r = await api.llamar("GET", "/panel/estadisticas", undefined, conClave);
    expect(r.estado).toBe(200);
    expect(r.encabezados.get("cache-control")).toBe("no-store");
    expect(r.cuerpo.dias).toHaveLength(7);
    expect(r.cuerpo.dias.at(-1)).toEqual({ fecha: "2026-11-25", sellos: 0, visitas: 0, canjes: 0, clientesNuevos: 0 });
    expect(r.cuerpo.totales).toEqual({ sellos: 0, visitas: 0, canjes: 0, clientesNuevos: 0 });
  });

  it("refleja un sello recién puesto en el día de hoy", async () => {
    api = await montarApi();
    const { token } = (await api.llamar("POST", "/clientes", { nombre: "Ana", telefono: "300", autorizaDatos: true })).cuerpo;
    await api.llamar("POST", "/sellos", { token, codigo: await nuevoCodigo(api) });
    const r = await api.llamar("GET", "/panel/estadisticas", undefined, conClave);
    expect(r.cuerpo.dias.at(-1)).toMatchObject({ fecha: "2026-11-25", sellos: 1, visitas: 1, clientesNuevos: 1 });
  });
});

describe("GET /panel/clientes (con la clave de la caja)", () => {
  it("sin clave devuelve 401", async () => {
    api = await montarApi();
    expect((await api.llamar("GET", "/panel/clientes")).estado).toBe(401);
  });

  it("sin clientes devuelve una lista vacía y no se guarda en caché", async () => {
    api = await montarApi();
    const r = await api.llamar("GET", "/panel/clientes", undefined, conClave);
    expect(r.estado).toBe(200);
    expect(r.encabezados.get("cache-control")).toBe("no-store");
    expect(r.cuerpo).toEqual({ clientes: [], hayMas: false });
  });

  it("lista a los clientes con sus sellos y deja buscar por nombre", async () => {
    api = await montarApi();
    const ana = (await api.llamar("POST", "/clientes", { ...persona, nombre: "Ana Gómez" })).cuerpo;
    await api.llamar("POST", "/clientes", { ...persona, nombre: "Luis Pérez", telefono: "3109998888" });
    await api.llamar("POST", "/sellos", { token: ana.token, codigo: await nuevoCodigo(api) });

    const todos = await api.llamar("GET", "/panel/clientes", undefined, conClave);
    expect(todos.cuerpo.clientes).toHaveLength(2);

    const buscada = await api.llamar("GET", "/panel/clientes?buscar=g%C3%B3mez", undefined, conClave);
    expect(buscada.cuerpo.clientes).toHaveLength(1);
    expect(buscada.cuerpo.clientes[0]).toMatchObject({ nombre: "Ana Gómez", sellos: 1, estado: "activa" });
    expect(buscada.cuerpo.clientes[0].ultimaVisita).toBe("2026-11-25T15:00:00.000Z");
  });

  it("si el buscador llega repetido o raro no se rompe", async () => {
    api = await montarApi();
    const r = await api.llamar("GET", "/panel/clientes?buscar=a&buscar=b", undefined, conClave);
    expect(r.estado).toBe(200);
  });
});

describe("POST /codigos/reservar (el cliente nuevo aparta su sello mientras crea la tarjeta)", () => {
  it("devuelve un comprobante y con él se sella aunque el código original ya haya vencido", async () => {
    api = await montarApi();
    const codigo = await nuevoCodigo(api);
    const reserva = await api.llamar("POST", "/codigos/reservar", { codigo });
    expect(reserva.estado).toBe(200);
    expect(reserva.encabezados.get("cache-control")).toBe("no-store");
    expect(reserva.cuerpo.comprobante.startsWith("r1.")).toBe(true);
    expect(reserva.cuerpo.venceEn).toBe("2026-11-25T15:20:00.000Z");

    // El cliente tarda 5 minutos en llenar el formulario: el código de la caja ya venció.
    api.reloj.avanzarMinutos(5);
    const { token } = await inscribir(api);
    const sello = await api.llamar("POST", "/sellos", { token, codigo: reserva.cuerpo.comprobante });
    expect([sello.estado, sello.cuerpo.sellos]).toEqual([200, 1]);
  });

  it("el comprobante sirve una sola vez", async () => {
    api = await montarApi();
    const { comprobante } = (await api.llamar("POST", "/codigos/reservar", { codigo: await nuevoCodigo(api) })).cuerpo;
    const a = await inscribir(api);
    const b = await inscribir(api);
    expect((await api.llamar("POST", "/sellos", { token: a.token, codigo: comprobante })).estado).toBe(200);
    const segundo = await api.llamar("POST", "/sellos", { token: b.token, codigo: comprobante });
    expect([segundo.estado, segundo.cuerpo.error.tipo]).toEqual([400, "CodigoInvalidoError"]);
  });

  it("reservar gasta el código de la caja: otro cliente ya no puede sellar con él", async () => {
    api = await montarApi();
    const codigo = await nuevoCodigo(api);
    await api.llamar("POST", "/codigos/reservar", { codigo });
    const { token } = await inscribir(api);
    const r = await api.llamar("POST", "/sellos", { token, codigo });
    expect([r.estado, r.cuerpo.error.tipo]).toEqual([400, "CodigoInvalidoError"]);
  });

  it("un código vencido o falso no se puede reservar", async () => {
    api = await montarApi();
    const codigo = await nuevoCodigo(api);
    api.reloj.avanzarMinutos(1);
    for (const malo of [codigo, "basura"]) {
      const r = await api.llamar("POST", "/codigos/reservar", { codigo: malo });
      expect([r.estado, r.cuerpo.error.tipo]).toEqual([400, "CodigoInvalidoError"]);
    }
  });

  it("sin el campo codigo devuelve 400 SolicitudInvalidaError", async () => {
    api = await montarApi();
    const r = await api.llamar("POST", "/codigos/reservar", {});
    expect([r.estado, r.cuerpo.error.tipo]).toEqual([400, "SolicitudInvalidaError"]);
  });

  it("al sellar con el comprobante se siguen aplicando las reglas: fuera de horario se rechaza y el comprobante no se gasta", async () => {
    api = await montarApi();
    api.reloj.avanzarMinutos(9 * 60 + 55); // 19:55 en Colombia: abierto
    const { comprobante } = (await api.llamar("POST", "/codigos/reservar", { codigo: await nuevoCodigo(api) })).cuerpo;
    const { token } = await inscribir(api);
    api.reloj.avanzarMinutos(6); // 20:01: cerrado, pero el comprobante sigue vigente
    for (let intento = 0; intento < 2; intento++) {
      const cerrado = await api.llamar("POST", "/sellos", { token, codigo: comprobante });
      expect([cerrado.estado, cerrado.cuerpo.error.tipo]).toEqual([403, "FueraDeHorarioError"]);
    }
  });
});

describe("configuración de las claves", () => {
  const casos = {} as unknown as CasosDeUso;
  const base = { origenesPermitidos: [], registro: new RegistroErroresEspia() };

  it("la clave de la caja no puede ser corta", () => {
    expect(() => crearApp(casos, { ...base, claveCaja: "corta" })).toThrow(/caja/);
  });
});

describe("CORS", () => {
  it("un origen permitido recibe las cabeceras y el preflight responde 204", async () => {
    api = await montarApi();
    const normal = await api.llamar("GET", "/salud", undefined, { origin: ORIGEN_PERMITIDO });
    expect(normal.encabezados.get("access-control-allow-origin")).toBe(ORIGEN_PERMITIDO);

    const previo = await api.llamar("OPTIONS", "/sellos", undefined, { origin: ORIGEN_PERMITIDO });
    expect(previo.estado).toBe(204);
    expect(previo.encabezados.get("access-control-allow-headers")).toContain("X-Clave-Caja");
  });

  it("el preflight se puede guardar en el navegador (evita un viaje extra en cada sello)", async () => {
    api = await montarApi();
    const previo = await api.llamar("OPTIONS", "/sellos", undefined, { origin: ORIGEN_PERMITIDO });
    expect(previo.encabezados.get("access-control-max-age")).toBe("7200");
  });

  it("un origen no permitido no recibe cabeceras CORS", async () => {
    api = await montarApi();
    const r = await api.llamar("GET", "/salud", undefined, { origin: "https://malicioso.example" });
    expect(r.encabezados.get("access-control-allow-origin")).toBeNull();
  });
});

describe("errores inesperados", () => {
  it("devuelve 500 genérico, no filtra el detalle y lo registra", async () => {
    api = await montarApi({
      consultar: {
        ejecutar: async () => {
          throw new Error("clave de la base: hunter2");
        },
      },
    });
    const r = await api.llamar("GET", "/tarjetas/cualquiera");
    expect([r.estado, r.cuerpo.error.tipo, r.cuerpo.error.mensaje]).toEqual([500, "ErrorInterno", "Error interno"]);
    expect(JSON.stringify(r.cuerpo)).not.toContain("hunter2");
    expect(api.registro.errores).toHaveLength(1);
  });
});
