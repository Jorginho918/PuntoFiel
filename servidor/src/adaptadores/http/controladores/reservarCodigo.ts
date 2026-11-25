import type { RequestHandler } from "express";
import type { ReservarCodigoPuerto } from "../../../puertos/entrada/ReservarCodigoPuerto";
import { cuerpoDe, texto } from "../lectura";

/** POST /codigos/reservar: el comprobante es único cada vez, así que no se guarda en caché. */
export function reservarCodigo(caso: ReservarCodigoPuerto): RequestHandler {
  return async (req, res) => {
    const { comprobante, venceEn } = await caso.ejecutar({ codigo: texto(cuerpoDe(req), "codigo") });
    res.set("Cache-Control", "no-store").json({ comprobante, venceEn: venceEn.toISOString() });
  };
}
