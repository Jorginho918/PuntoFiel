import type { RequestHandler } from "express";
import type { SellarTarjetaPuerto } from "../../../puertos/entrada/SellarTarjetaPuerto";
import { cuerpoDe, texto } from "../lectura";

/** POST /sellos */
export function sellarTarjeta(caso: SellarTarjetaPuerto): RequestHandler {
  return async (req, res) => {
    const cuerpo = cuerpoDe(req);
    res.json(await caso.ejecutar({ token: texto(cuerpo, "token"), codigo: texto(cuerpo, "codigo") }));
  };
}
