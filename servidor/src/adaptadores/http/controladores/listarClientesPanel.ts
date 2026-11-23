import type { RequestHandler } from "express";
import type { ListarClientesPanelPuerto } from "../../../puertos/entrada/ListarClientesPanelPuerto";

/**
 * GET /panel/clientes?buscar=texto: la lista cambia con cada sello, así que no se guarda en caché.
 * Si `buscar` llega repetido o con otra forma (no es un texto), se ignora.
 */
export function listarClientesPanel(caso: ListarClientesPanelPuerto): RequestHandler {
  return async (req, res) => {
    const buscar = typeof req.query.buscar === "string" ? req.query.buscar : undefined;
    res.set("Cache-Control", "no-store").json(await caso.ejecutar({ buscar }));
  };
}
