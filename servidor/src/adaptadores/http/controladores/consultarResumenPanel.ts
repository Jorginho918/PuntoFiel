import type { RequestHandler } from "express";
import type { ConsultarResumenPanelPuerto } from "../../../puertos/entrada/ConsultarResumenPanelPuerto";

/** GET /panel/resumen: son cifras en vivo, así que no se guardan en caché. */
export function consultarResumenPanel(caso: ConsultarResumenPanelPuerto): RequestHandler {
  return async (_req, res) => {
    res.set("Cache-Control", "no-store").json(await caso.ejecutar());
  };
}
