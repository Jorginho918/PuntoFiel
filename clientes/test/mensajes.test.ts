import { describe, expect, it } from "vitest";
import { ErrorDeApi, ErrorDeRed } from "../src/compartido/api";
import { MENSAJE_QR_VENCIDO, mensajeDeError, mensajeSelloAgregado, mensajeSelloGuardado } from "../src/compartido/mensajes";

/** Todos los errores que el servidor puede devolver (manejadorDeErrores.ts). */
const TIPOS_DEL_SERVIDOR = [
  "SolicitudInvalidaError",
  "DatosClienteInvalidosError",
  "AutorizacionRequeridaError",
  "CodigoInvalidoError",
  "NoAutorizadoError",
  "TarjetaBloqueadaError",
  "FueraDeHorarioError",
  "TarjetaNoEncontradaError",
  "ClienteNoEncontradoError",
  "RutaNoEncontradaError",
  "PremioNoDisponibleError",
  "ConflictoDeConcurrenciaError",
  "LimiteDiarioError",
  "SelloDemasiadoProntoError",
  "ErrorInterno",
];

describe("mensajeDeError", () => {
  it.each(TIPOS_DEL_SERVIDOR)("%s tiene un mensaje propio, en español y para una persona", (tipo) => {
    const mensaje = mensajeDeError(new ErrorDeApi(400, tipo, "mensaje técnico del servidor"));
    expect(mensaje).not.toBe(mensajeDeError(new ErrorDeApi(400, "TipoInventado", "x")));
    expect(mensaje).not.toContain("Error");
    expect(mensaje).not.toContain("técnico");
  });

  it("un tipo desconocido recibe un mensaje genérico, sin filtrar el texto técnico", () => {
    const mensaje = mensajeDeError(new ErrorDeApi(418, "TipoInventado", "detalle interno secreto"));
    expect(mensaje).toBe("Algo salió mal. Intenta de nuevo.");
  });

  it("la falta de conexión tiene su propio mensaje", () => {
    expect(mensajeDeError(new ErrorDeRed())).toContain("conexión");
  });

  it("cualquier otra cosa lanzada recibe el mensaje genérico", () => {
    expect(mensajeDeError(new Error("boom"))).toBe("Algo salió mal. Intenta de nuevo.");
    expect(mensajeDeError("texto suelto")).toBe("Algo salió mal. Intenta de nuevo.");
  });

  it("el rechazo antitrampa explica qué hacer", () => {
    expect(mensajeDeError(new ErrorDeApi(429, "SelloDemasiadoProntoError", "x"))).toContain("Espera");
    expect(mensajeDeError(new ErrorDeApi(429, "LimiteDiarioError", "x"))).toContain("mañana");
  });
});

describe("mensajeSelloGuardado (cliente nuevo que escaneó antes de crear su tarjeta)", () => {
  it("avisa que el sello ya está guardado y cuánto tiempo tiene para terminar", () => {
    const aviso = mensajeSelloGuardado(new Date("2026-11-25T15:20:00Z"), new Date("2026-11-25T15:00:10Z"));
    expect(aviso).toContain("20 minutos");
    expect(aviso).toContain("guardado");
  });

  it("redondea los minutos y con 1 minuto usa el singular", () => {
    expect(mensajeSelloGuardado(new Date("2026-11-25T15:01:00Z"), new Date("2026-11-25T15:00:00Z"))).toContain("1 minuto.");
  });

  it("si queda menos de un minuto igual dice 1 minuto (nunca 0)", () => {
    expect(mensajeSelloGuardado(new Date("2026-11-25T15:00:20Z"), new Date("2026-11-25T15:00:00Z"))).toContain("1 minuto");
  });
});

describe("MENSAJE_QR_VENCIDO", () => {
  it("explica que el QR venció y qué hacer: crear la tarjeta y escanear otra vez", () => {
    expect(MENSAJE_QR_VENCIDO).toContain("venció");
    expect(MENSAJE_QR_VENCIDO).toContain("escanea otra vez");
  });
});

describe("mensajeSelloAgregado", () => {
  it("dice cuántos sellos se sumaron y cuántos lleva la tarjeta", () => {
    expect(mensajeSelloAgregado(1, 3)).toBe("+1 sello · llevas 3");
  });

  it("usa el plural cuando se suma más de uno (por ejemplo, el doble sello)", () => {
    expect(mensajeSelloAgregado(2, 5)).toBe("+2 sellos · llevas 5");
  });
});
