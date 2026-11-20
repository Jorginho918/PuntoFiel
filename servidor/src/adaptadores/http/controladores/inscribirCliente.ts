import type { RequestHandler } from "express";
import type { InscribirClientePuerto } from "../../../puertos/entrada/InscribirClientePuerto";
import { booleano, cuerpoDe, texto, textoOpcional } from "../lectura";

/** POST /clientes: recibe, llama al caso de uso y responde. Sin reglas de negocio. */
export function inscribirCliente(caso: InscribirClientePuerto): RequestHandler {
  return async (req, res) => {
    const cuerpo = cuerpoDe(req);
    const salida = await caso.ejecutar({
      nombre: texto(cuerpo, "nombre"),
      telefono: texto(cuerpo, "telefono"),
      autorizaDatos: booleano(cuerpo, "autorizaDatos"),
      fechaNacimiento: textoOpcional(cuerpo, "fechaNacimiento"),
      dispositivo: req.get("user-agent") ?? "",
    });
    res.status(201).json(salida);
  };
}
