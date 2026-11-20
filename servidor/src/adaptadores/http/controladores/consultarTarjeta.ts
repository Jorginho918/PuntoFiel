import type { RequestHandler } from "express";
import type { ConsultarTarjetaPuerto } from "../../../puertos/entrada/ConsultarTarjetaPuerto";
import { parametro } from "../lectura";

/** GET /tarjetas/:token */
export function consultarTarjeta(caso: ConsultarTarjetaPuerto): RequestHandler {
  return async (req, res) => {
    res.json(await caso.ejecutar({ token: parametro(req, "token") }));
  };
}
