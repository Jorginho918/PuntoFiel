import type { ErrorRequestHandler } from "express";
import {
  AutorizacionRequeridaError,
  ClienteNoEncontradoError,
  CodigoInvalidoError,
  ConflictoDeConcurrenciaError,
  DatosClienteInvalidosError,
  FueraDeHorarioError,
  LimiteDiarioError,
  PremioNoDisponibleError,
  SelloDemasiadoProntoError,
  TarjetaBloqueadaError,
  TarjetaNoEncontradaError,
} from "../../dominio/errores";
import type { RegistroErrores } from "../../puertos/salida/RegistroErrores";
import { NoAutorizadoError, RutaNoEncontradaError, SolicitudInvalidaError } from "./errores";

/** Cada error conocido tiene su código HTTP; agregar uno es agregar una fila, no un `if`. */
const ESTADO_POR_ERROR = new Map<Function, number>([
  [SolicitudInvalidaError, 400],
  [DatosClienteInvalidosError, 400],
  [AutorizacionRequeridaError, 400],
  [CodigoInvalidoError, 400],
  [NoAutorizadoError, 401],
  [TarjetaBloqueadaError, 403],
  [FueraDeHorarioError, 403],
  [TarjetaNoEncontradaError, 404],
  [ClienteNoEncontradoError, 404],
  [RutaNoEncontradaError, 404],
  [PremioNoDisponibleError, 409],
  [ConflictoDeConcurrenciaError, 409],
  [LimiteDiarioError, 429],
  [SelloDemasiadoProntoError, 429],
]);

function estadoDeClienteDeExpress(error: unknown): number | undefined {
  const estado = (error as { status?: unknown } | null)?.status;
  return typeof estado === "number" && estado >= 400 && estado < 500 ? estado : undefined;
}

/** Convierte cualquier error en una respuesta JSON; lo inesperado se registra y no se detalla. */
export function manejadorDeErrores(registro: RegistroErrores): ErrorRequestHandler {
  return (error, _req, res, _next) => {
    const conocido = ESTADO_POR_ERROR.get(Object(error).constructor as Function);
    if (conocido !== undefined) {
      const { name, message } = error as Error;
      res.status(conocido).json({ error: { tipo: name, mensaje: message } });
      return;
    }

    // Errores del propio Express (JSON mal formado, cuerpo muy grande...).
    const delCliente = estadoDeClienteDeExpress(error);
    if (delCliente !== undefined) {
      res.status(delCliente).json({ error: { tipo: "SolicitudInvalidaError", mensaje: "Solicitud inválida" } });
      return;
    }

    registro.registrar("http", error);
    res.status(500).json({ error: { tipo: "ErrorInterno", mensaje: "Error interno" } });
  };
}
