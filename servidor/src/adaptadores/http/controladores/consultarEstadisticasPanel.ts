import type { RequestHandler } from "express";
import type { ConsultarEstadisticasPanelPuerto } from "../../../puertos/entrada/ConsultarEstadisticasPanelPuerto";

/** GET /panel/estadisticas: cifras en vivo, así que no se guardan en caché. */
export function consultarEstadisticasPanel(caso: ConsultarEstadisticasPanelPuerto): RequestHandler {
  return async (_req, res) => {
    res.set("Cache-Control", "no-store").json(await caso.ejecutar());
  };
}
