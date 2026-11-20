import type { RequestHandler } from "express";
import type { CanjearPremioPuerto } from "../../../puertos/entrada/CanjearPremioPuerto";
import { cuerpoDe, texto } from "../lectura";

/** POST /canjes */
export function canjearPremio(caso: CanjearPremioPuerto): RequestHandler {
  return async (req, res) => {
    res.json(await caso.ejecutar({ token: texto(cuerpoDe(req), "token") }));
  };
}
