import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { RelojFijo } from "../src/adaptadores/reloj/RelojFijo";
import { componerSistema, type Entorno } from "../src/main";

const MIERCOLES_10AM = new Date("2026-11-25T15:00:00Z");

const ENTORNO_BASE: Entorno = {
  PERSISTENCIA: "memoria",
  SECRETO_QR: "secreto-de-prueba-de-al-menos-32-caracteres",
  CLAVE_CAJA: "clave-de-la-caja-1234",
  CLAVE_DUENO: "clave-del-dueno-5678",
  ORIGENES_PERMITIDOS: "https://puntofiel.pages.dev, http://localhost:5173",
};

let servidor: Server | undefined;
afterEach(async () => {
  await new Promise<void>((resolver) => (servidor ? servidor.close(() => resolver()) : resolver()));
  servidor = undefined;
});

async function levantar(entorno: Entorno = ENTORNO_BASE) {
  const sistema = componerSistema(entorno, new RelojFijo(MIERCOLES_10AM));
  servidor = await new Promise<Server>((resolver) => {
    const s = sistema.app.listen(0, "127.0.0.1", () => resolver(s));
  });
  const url = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  const pedir = async (metodo: string, ruta: string, cuerpo?: unknown, encabezados: Record<string, string> = {}) => {
    const r = await fetch(url + ruta, {
      method: metodo,
      headers: { ...(cuerpo === undefined ? {} : { "content-type": "application/json" }), ...encabezados },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
    return { estado: r.status, cuerpo: await r.json() };
  };
  return { sistema, pedir };
}

describe("componerSistema: recorrido completo con persistencia en memoria", () => {
  it("inscribe, genera el QR, sella, consulta y el panel del dueño cuenta el sello", async () => {
    const { pedir } = await levantar();

    const alta = await pedir("POST", "/clientes", { nombre: "Ana", telefono: "300", autorizaDatos: true });
    expect(alta.estado).toBe(201);
    expect(alta.cuerpo.tarjetaDigital.tipo).toBe("pwa");
    expect(alta.cuerpo.tarjetaDigital.enlace).toContain(alta.cuerpo.token);

    const qr = await pedir("GET", "/caja/qr", undefined, { "x-clave-caja": ENTORNO_BASE.CLAVE_CAJA as string });
    const sello = await pedir("POST", "/sellos", { token: alta.cuerpo.token, codigo: qr.cuerpo.codigo });
    expect([sello.estado, sello.cuerpo.sellos]).toEqual([200, 1]);

    const tarjeta = await pedir("GET", `/tarjetas/${alta.cuerpo.token}`);
    expect([tarjeta.estado, tarjeta.cuerpo.sellos]).toEqual([200, 1]);
    const panel = await pedir("GET", "/panel/resumen", undefined, { "x-clave-dueno": ENTORNO_BASE.CLAVE_DUENO as string });
    expect(panel.estado).toBe(200);
    expect(panel.cuerpo).toMatchObject({ clientes: { totales: 1, nuevosHoy: 1 }, hoy: { sellos: 1, visitas: 1 } });
  });

  it("los límites vienen del entorno: con horario de 12 a 20 el sello de las 10:00 se rechaza", async () => {
    const { pedir } = await levantar({ ...ENTORNO_BASE, HORA_APERTURA: "12", HORA_CIERRE: "20" });
    const alta = await pedir("POST", "/clientes", { nombre: "Ana", telefono: "300", autorizaDatos: true });
    const qr = await pedir("GET", "/caja/qr", undefined, { "x-clave-caja": ENTORNO_BASE.CLAVE_CAJA as string });
    const sello = await pedir("POST", "/sellos", { token: alta.cuerpo.token, codigo: qr.cuerpo.codigo });
    expect([sello.estado, sello.cuerpo.error.tipo]).toEqual([403, "FueraDeHorarioError"]);
  });

  it("solo las webs de ORIGENES_PERMITIDOS reciben CORS (se ignoran los espacios)", async () => {
    const { sistema } = await levantar();
    expect(sistema.app).toBeDefined();
    const url = `http://127.0.0.1:${(servidor?.address() as AddressInfo).port}`;
    const r = await fetch(url + "/salud", { headers: { origin: "http://localhost:5173" } });
    expect(r.headers.get("access-control-allow-origin")).toBe("http://localhost:5173");
  });
});

describe("componerSistema: configuración incorrecta falla al arrancar, con un mensaje claro", () => {
  it.each(["SECRETO_QR", "CLAVE_CAJA", "CLAVE_DUENO"])("falta %s", (nombre) => {
    expect(() => componerSistema({ ...ENTORNO_BASE, [nombre]: undefined })).toThrow(`Falta la variable de entorno ${nombre}`);
  });

  it("la clave del dueño no puede ser igual a la de la caja", () => {
    expect(() => componerSistema({ ...ENTORNO_BASE, CLAVE_DUENO: ENTORNO_BASE.CLAVE_CAJA })).toThrow(/distinta/);
  });

  it("PERSISTENCIA desconocida", () => {
    expect(() => componerSistema({ ...ENTORNO_BASE, PERSISTENCIA: "mongo" })).toThrow(/PERSISTENCIA/);
  });

  it("con PERSISTENCIA=supabase exige la URL y la clave de servicio", () => {
    expect(() => componerSistema({ ...ENTORNO_BASE, PERSISTENCIA: "supabase" })).toThrow("Falta la variable de entorno SUPABASE_URL");
    expect(() =>
      componerSistema({ ...ENTORNO_BASE, PERSISTENCIA: "supabase", SUPABASE_URL: "https://x.supabase.co" }),
    ).toThrow("Falta la variable de entorno SUPABASE_SERVICE_KEY");
  });

  it("un número mal escrito se rechaza en vez de ignorarse", () => {
    expect(() => componerSistema({ ...ENTORNO_BASE, HORA_APERTURA: "ocho" })).toThrow(/HORA_APERTURA/);
  });

  it("sin PERSISTENCIA se usa memoria", () => {
    expect(() => componerSistema({ ...ENTORNO_BASE, PERSISTENCIA: undefined })).not.toThrow();
  });
});
