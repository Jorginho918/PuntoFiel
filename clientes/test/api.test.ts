import { describe, expect, it } from "vitest";
import { crearClienteApi, ErrorDeApi, ErrorDeRed } from "../src/compartido/api";

interface Llamada {
  url: string;
  metodo: string;
  encabezados: Record<string, string>;
  cuerpo: unknown;
}

/** fetch falso: anota la llamada y responde lo que se le diga. */
function fetchFalso(respuesta: { estado?: number; cuerpo?: unknown; texto?: string } = {}) {
  const llamadas: Llamada[] = [];
  const fn = (async (url: string, init?: RequestInit) => {
    llamadas.push({
      url,
      metodo: init?.method ?? "GET",
      encabezados: (init?.headers ?? {}) as Record<string, string>,
      cuerpo: typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
    });
    const estado = respuesta.estado ?? 200;
    const texto = respuesta.texto ?? JSON.stringify(respuesta.cuerpo ?? {});
    return new Response(texto, { status: estado });
  }) as unknown as typeof fetch;
  return { fn, llamadas };
}

const BASE = "https://api.test";

describe("crearClienteApi: las peticiones", () => {
  it("inscribir hace POST /clientes con el cuerpo en JSON", async () => {
    const { fn, llamadas } = fetchFalso({ estado: 201, cuerpo: { token: "t" } });
    await crearClienteApi(BASE, fn).inscribir({ nombre: "Ana", telefono: "300", autorizaDatos: true });
    expect(llamadas[0]).toMatchObject({
      url: `${BASE}/clientes`,
      metodo: "POST",
      cuerpo: { nombre: "Ana", telefono: "300", autorizaDatos: true },
    });
    expect(llamadas[0]?.encabezados["content-type"]).toBe("application/json");
  });

  it("consultar hace GET /tarjetas/:token y codifica el token", async () => {
    const { fn, llamadas } = fetchFalso();
    await crearClienteApi(BASE, fn).consultar("a b/c");
    expect(llamadas[0]).toMatchObject({ url: `${BASE}/tarjetas/a%20b%2Fc`, metodo: "GET" });
  });

  it("sellar hace POST /sellos con token y código", async () => {
    const { fn, llamadas } = fetchFalso();
    await crearClienteApi(BASE, fn).sellar("tok", "v1.x.1.f");
    expect(llamadas[0]).toMatchObject({ url: `${BASE}/sellos`, metodo: "POST", cuerpo: { token: "tok", codigo: "v1.x.1.f" } });
  });

  it("reservarCodigo hace POST /codigos/reservar con el código y devuelve el comprobante", async () => {
    const { fn, llamadas } = fetchFalso({ cuerpo: { comprobante: "r1.a.1.f", venceEn: "2026-11-25T15:20:00.000Z" } });
    const r = await crearClienteApi(BASE, fn).reservarCodigo("v1.x.1.f");
    expect(llamadas[0]).toMatchObject({ url: `${BASE}/codigos/reservar`, metodo: "POST", cuerpo: { codigo: "v1.x.1.f" } });
    expect(r).toEqual({ comprobante: "r1.a.1.f", venceEn: "2026-11-25T15:20:00.000Z" });
  });

  it("canjear y generarCodigo mandan la clave de la caja en X-Clave-Caja", async () => {
    const { fn, llamadas } = fetchFalso();
    const api = crearClienteApi(BASE, fn);
    await api.canjear("tok", "mi-clave");
    await api.generarCodigo("mi-clave");
    expect(llamadas[0]).toMatchObject({ url: `${BASE}/canjes`, metodo: "POST", cuerpo: { token: "tok" } });
    expect(llamadas[0]?.encabezados["x-clave-caja"]).toBe("mi-clave");
    expect(llamadas[1]).toMatchObject({ url: `${BASE}/caja/qr`, metodo: "GET" });
    expect(llamadas[1]?.encabezados["x-clave-caja"]).toBe("mi-clave");
  });

  it("resumenPanel hace GET /panel/resumen con la clave de la caja en X-Clave-Caja (ya no hay clave del dueño)", async () => {
    const { fn, llamadas } = fetchFalso({ cuerpo: { fecha: "2026-11-25" } });
    await crearClienteApi(BASE, fn).resumenPanel("mi-clave");
    expect(llamadas[0]).toMatchObject({ url: `${BASE}/panel/resumen`, metodo: "GET" });
    expect(llamadas[0]?.encabezados["x-clave-caja"]).toBe("mi-clave");
    expect(llamadas[0]?.encabezados["x-clave-dueno"]).toBeUndefined();
  });

  it("estadisticasPanel hace GET /panel/estadisticas con la clave de la caja", async () => {
    const { fn, llamadas } = fetchFalso({ cuerpo: { dias: [] } });
    await crearClienteApi(BASE, fn).estadisticasPanel("mi-clave");
    expect(llamadas[0]).toMatchObject({ url: `${BASE}/panel/estadisticas`, metodo: "GET" });
    expect(llamadas[0]?.encabezados["x-clave-caja"]).toBe("mi-clave");
  });

  it("clientesPanel hace GET /panel/clientes y manda lo buscado codificado, solo si hay algo", async () => {
    const { fn, llamadas } = fetchFalso({ cuerpo: { clientes: [] } });
    const api = crearClienteApi(BASE, fn);
    await api.clientesPanel("mi-clave", "Ana & Luis");
    await api.clientesPanel("mi-clave", "");
    expect(llamadas[0]?.url).toBe(`${BASE}/panel/clientes?buscar=Ana%20%26%20Luis`);
    expect(llamadas[1]?.url).toBe(`${BASE}/panel/clientes`);
    expect(llamadas[0]?.encabezados["x-clave-caja"]).toBe("mi-clave");
  });

  it("ignora la barra final de la dirección base", async () => {
    const { fn, llamadas } = fetchFalso();
    await crearClienteApi(`${BASE}/`, fn).consultar("t");
    expect(llamadas[0]?.url).toBe(`${BASE}/tarjetas/t`);
  });

  it("devuelve el JSON de una respuesta correcta", async () => {
    const { fn } = fetchFalso({ cuerpo: { sellos: 3 } });
    expect(await crearClienteApi(BASE, fn).consultar("t")).toEqual({ sellos: 3 });
  });
});

describe("crearClienteApi: los errores", () => {
  it("una respuesta de error de la API se convierte en ErrorDeApi con su tipo y estado", async () => {
    const { fn } = fetchFalso({
      estado: 429,
      cuerpo: { error: { tipo: "SelloDemasiadoProntoError", mensaje: "Debe esperar 10 minutos entre sellos" } },
    });
    const error = await crearClienteApi(BASE, fn).sellar("t", "c").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorDeApi);
    expect(error).toMatchObject({ estado: 429, tipo: "SelloDemasiadoProntoError" });
  });

  it("si el servidor responde algo que no es JSON (ej. un 502 de Render) devuelve un ErrorDeApi genérico", async () => {
    const { fn } = fetchFalso({ estado: 502, texto: "<html>Bad Gateway</html>" });
    const error = await crearClienteApi(BASE, fn).consultar("t").catch((e: unknown) => e);
    expect(error).toMatchObject({ estado: 502, tipo: "RespuestaInesperada" });
  });

  it("si no hay conexión lanza ErrorDeRed", async () => {
    const caido = (async () => {
      throw new TypeError("Failed to fetch");
    }) as unknown as typeof fetch;
    await expect(crearClienteApi(BASE, caido).consultar("t")).rejects.toBeInstanceOf(ErrorDeRed);
  });
});
