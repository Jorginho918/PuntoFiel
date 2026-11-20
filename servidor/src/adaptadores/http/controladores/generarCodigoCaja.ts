import type { RequestHandler } from "express";
import type { GenerarCodigoCajaPuerto } from "../../../puertos/entrada/GenerarCodigoCajaPuerto";

/** GET /caja/qr: el código cambia cada vez, así que no se guarda en caché. */
export function generarCodigoCaja(caso: GenerarCodigoCajaPuerto): RequestHandler {
  return async (_req, res) => {
    const { codigo, venceEn } = await caso.ejecutar();
    res.set("Cache-Control", "no-store").json({ codigo, venceEn: venceEn.toISOString() });
  };
}
