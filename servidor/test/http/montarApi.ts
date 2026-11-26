import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { PublicadorEnMemoria } from "../../src/adaptadores/notificaciones/PublicadorEnMemoria";
import { QRDinamicoFirmado } from "../../src/adaptadores/lectores/QRDinamicoFirmado";
import { crearApp, type CasosDeUso } from "../../src/adaptadores/http/crearApp";
import { MemoriaConsultaClientesPanel } from "../../src/adaptadores/persistencia/MemoriaConsultaClientesPanel";
import { MemoriaConsultaEstadisticas } from "../../src/adaptadores/persistencia/MemoriaConsultaEstadisticas";
import { MemoriaConsultaResumen } from "../../src/adaptadores/persistencia/MemoriaConsultaResumen";
import { MemoriaRepositorioClientes } from "../../src/adaptadores/persistencia/MemoriaRepositorioClientes";
import { MemoriaRepositorioCanjes } from "../../src/adaptadores/persistencia/MemoriaRepositorioCanjes";
import { MemoriaRepositorioCodigosUsados } from "../../src/adaptadores/persistencia/MemoriaRepositorioCodigosUsados";
import { MemoriaRepositorioMovimientos } from "../../src/adaptadores/persistencia/MemoriaRepositorioMovimientos";
import { MemoriaRepositorioTarjetas } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetas";
import { MemoriaRepositorioTarjetasDigitales } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetasDigitales";
import { RelojFijo } from "../../src/adaptadores/reloj/RelojFijo";
import { FabricaPWA } from "../../src/adaptadores/tarjetas/FabricaPWA";
import { CanjearPremio } from "../../src/aplicacion/CanjearPremio";
import { ConsultarEstadisticasPanel } from "../../src/aplicacion/ConsultarEstadisticasPanel";
import { ListarClientesPanel } from "../../src/aplicacion/ListarClientesPanel";
import { ConsultarResumenPanel } from "../../src/aplicacion/ConsultarResumenPanel";
import { ConsultarTarjeta } from "../../src/aplicacion/ConsultarTarjeta";
import { GenerarCodigoCaja } from "../../src/aplicacion/GenerarCodigoCaja";
import { InscribirCliente } from "../../src/aplicacion/InscribirCliente";
import { ReservarCodigo } from "../../src/aplicacion/ReservarCodigo";
import { SellarTarjeta } from "../../src/aplicacion/SellarTarjeta";
import { SelectorDeFabrica } from "../../src/aplicacion/SelectorDeFabrica";
import { DobleSello } from "../../src/dominio/DobleSello";
import { PoliticaAntitrampa } from "../../src/dominio/PoliticaAntitrampa";
import { ProductoGratis } from "../../src/dominio/ProductoGratis";
import { SelectorDeRegla } from "../../src/dominio/SelectorDeRegla";
import { SelloCumpleanos } from "../../src/dominio/SelloCumpleanos";
import { SelloNormal } from "../../src/dominio/SelloNormal";
import { GeneradorSecuencial, RegistroErroresEspia } from "../aplicacion/dobles";

export const CLAVE_CAJA = "clave-de-la-caja-1234";
export const ORIGEN_PERMITIDO = "https://puntofiel.pages.dev";
const MIERCOLES_10AM = new Date("2026-11-25T15:00:00Z");

/** Arma la API real con todo en memoria y la deja escuchando en un puerto libre. */
export async function montarApi(sobrescribir: Partial<CasosDeUso> = {}) {
  const tarjetas = new MemoriaRepositorioTarjetas();
  const clientes = new MemoriaRepositorioClientes();
  const movimientos = new MemoriaRepositorioMovimientos();
  const canjes = new MemoriaRepositorioCanjes();
  const reloj = new RelojFijo(MIERCOLES_10AM);
  const generador = new GeneradorSecuencial();
  const registro = new RegistroErroresEspia();
  const qr = new QRDinamicoFirmado({
    secreto: "secreto-de-prueba-de-al-menos-32-caracteres",
    reloj,
    usados: new MemoriaRepositorioCodigosUsados(reloj),
    generador,
  });
  const digitales = new MemoriaRepositorioTarjetasDigitales();
  const fabricas = new SelectorDeFabrica([], new FabricaPWA("https://puntofiel.test"));
  const publicador = new PublicadorEnMemoria(registro);

  const casos: CasosDeUso = {
    inscribir: new InscribirCliente({ clientes, tarjetas, digitales, fabricas, reloj, generador }),
    consultar: new ConsultarTarjeta({ tarjetas, movimientos, clientes, recompensa: new ProductoGratis("Café") }),
    generarCodigo: new GenerarCodigoCaja({ generador: qr }),
    reservarCodigo: new ReservarCodigo({ reservador: qr }),
    sellar: new SellarTarjeta({
      lector: qr,
      tarjetas,
      clientes,
      movimientos,
      selector: new SelectorDeRegla(new SelloNormal(), [new DobleSello(2), new SelloCumpleanos()]),
      politica: new PoliticaAntitrampa({ minutosEntreSellos: 10, maxSellosPorDia: 3, horaApertura: 8, horaCierre: 20 }),
      reloj,
      publicador,
      generador,
      registro,
    }),
    canjear: new CanjearPremio({
      tarjetas,
      canjes,
      recompensa: new ProductoGratis("Café"),
      reloj,
      publicador,
      generador,
    }),
    resumenPanel: new ConsultarResumenPanel({
      resumen: new MemoriaConsultaResumen({ clientes, tarjetas, movimientos, canjes }),
      reloj,
    }),
    estadisticasPanel: new ConsultarEstadisticasPanel({
      estadisticas: new MemoriaConsultaEstadisticas({ clientes, movimientos, canjes }),
      reloj,
    }),
    clientesPanel: new ListarClientesPanel({
      clientes: new MemoriaConsultaClientesPanel({ clientes, tarjetas, movimientos }),
    }),
    ...sobrescribir,
  };

  const app = crearApp(casos, {
    claveCaja: CLAVE_CAJA,
    origenesPermitidos: [ORIGEN_PERMITIDO],
    registro,
  });
  const servidor: Server = await new Promise((resolver) => {
    const s = app.listen(0, "127.0.0.1", () => resolver(s));
  });
  const url = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;

  async function llamar(metodo: string, ruta: string, cuerpo?: unknown, encabezados: Record<string, string> = {}) {
    const respuesta = await fetch(url + ruta, {
      method: metodo,
      headers: { ...(cuerpo === undefined ? {} : { "content-type": "application/json" }), ...encabezados },
      body: cuerpo === undefined ? undefined : typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo),
    });
    const texto = await respuesta.text();
    return { estado: respuesta.status, encabezados: respuesta.headers, cuerpo: texto === "" ? null : JSON.parse(texto) };
  }

  return {
    llamar,
    tarjetas,
    reloj,
    registro,
    cerrar: () => new Promise<void>((resolver) => servidor.close(() => resolver())),
  };
}
