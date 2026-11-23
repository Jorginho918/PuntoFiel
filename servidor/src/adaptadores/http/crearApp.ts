import express, { type Express } from "express";
import type { CanjearPremioPuerto } from "../../puertos/entrada/CanjearPremioPuerto";
import type { ConsultarEstadisticasPanelPuerto } from "../../puertos/entrada/ConsultarEstadisticasPanelPuerto";
import type { ListarClientesPanelPuerto } from "../../puertos/entrada/ListarClientesPanelPuerto";
import type { ConsultarResumenPanelPuerto } from "../../puertos/entrada/ConsultarResumenPanelPuerto";
import type { ConsultarTarjetaPuerto } from "../../puertos/entrada/ConsultarTarjetaPuerto";
import type { GenerarCodigoCajaPuerto } from "../../puertos/entrada/GenerarCodigoCajaPuerto";
import type { InscribirClientePuerto } from "../../puertos/entrada/InscribirClientePuerto";
import type { SellarTarjetaPuerto } from "../../puertos/entrada/SellarTarjetaPuerto";
import type { RegistroErrores } from "../../puertos/salida/RegistroErrores";
import { canjearPremio } from "./controladores/canjearPremio";
import { consultarEstadisticasPanel } from "./controladores/consultarEstadisticasPanel";
import { listarClientesPanel } from "./controladores/listarClientesPanel";
import { consultarResumenPanel } from "./controladores/consultarResumenPanel";
import { consultarTarjeta } from "./controladores/consultarTarjeta";
import { generarCodigoCaja } from "./controladores/generarCodigoCaja";
import { inscribirCliente } from "./controladores/inscribirCliente";
import { sellarTarjeta } from "./controladores/sellarTarjeta";
import { RutaNoEncontradaError } from "./errores";
import { manejadorDeErrores } from "./manejadorDeErrores";
import { cors, exigirClave } from "./middlewares";

/** Los controladores solo conocen estos puertos de entrada, nunca las clases concretas. */
export interface CasosDeUso {
  readonly inscribir: InscribirClientePuerto;
  readonly consultar: ConsultarTarjetaPuerto;
  readonly generarCodigo: GenerarCodigoCajaPuerto;
  readonly sellar: SellarTarjetaPuerto;
  readonly canjear: CanjearPremioPuerto;
  readonly resumenPanel: ConsultarResumenPanelPuerto;
  readonly estadisticasPanel: ConsultarEstadisticasPanelPuerto;
  readonly clientesPanel: ListarClientesPanelPuerto;
}

export interface ConfigHttp {
  /** Clave de la tablet y del cajero (QR y canjes). */
  readonly claveCaja: string;
  /** Clave del dueño (panel). Debe ser distinta a la de la caja: el cajero no ve el panel. */
  readonly claveDueno: string;
  /** Webs autorizadas a llamar a la API desde el navegador. */
  readonly origenesPermitidos: readonly string[];
  readonly registro: RegistroErrores;
}

const LARGO_MINIMO_CLAVE = 12;

export function crearApp(casos: CasosDeUso, config: ConfigHttp): Express {
  if (config.claveCaja.length < LARGO_MINIMO_CLAVE) {
    throw new Error(`La clave de la caja debe tener al menos ${LARGO_MINIMO_CLAVE} caracteres`);
  }
  if (config.claveDueno.length < LARGO_MINIMO_CLAVE) {
    throw new Error(`La clave del dueño debe tener al menos ${LARGO_MINIMO_CLAVE} caracteres`);
  }
  if (config.claveDueno === config.claveCaja) {
    throw new Error("La clave del dueño debe ser distinta a la de la caja");
  }
  const soloCaja = exigirClave("x-clave-caja", config.claveCaja);
  const soloDueno = exigirClave("x-clave-dueno", config.claveDueno);

  const app = express();
  app.disable("x-powered-by");
  app.use(cors(config.origenesPermitidos));
  app.use(express.json({ limit: "10kb" }));

  app.get("/salud", (_req, res) => {
    res.json({ estado: "ok" });
  });
  app.post("/clientes", inscribirCliente(casos.inscribir));
  app.get("/tarjetas/:token", consultarTarjeta(casos.consultar));
  app.get("/caja/qr", soloCaja, generarCodigoCaja(casos.generarCodigo));
  app.post("/sellos", sellarTarjeta(casos.sellar));
  app.post("/canjes", soloCaja, canjearPremio(casos.canjear));
  app.get("/panel/resumen", soloDueno, consultarResumenPanel(casos.resumenPanel));
  app.get("/panel/estadisticas", soloDueno, consultarEstadisticasPanel(casos.estadisticasPanel));
  app.get("/panel/clientes", soloDueno, listarClientesPanel(casos.clientesPanel));

  app.use((_req, _res, next) => next(new RutaNoEncontradaError()));
  app.use(manejadorDeErrores(config.registro));
  return app;
}
