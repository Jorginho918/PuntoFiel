import { aMomentoLocal, inicioDelDia, MILISEGUNDOS_POR_DIA } from "../dominio/MomentoLocal";
import type {
  ConsultarResumenPanelPuerto,
  ResumenPanelSalida,
} from "../puertos/entrada/ConsultarResumenPanelPuerto";
import type { ConsultaResumen } from "../puertos/salida/ConsultaResumen";
import type { Reloj } from "../puertos/salida/Reloj";

export interface DependenciasConsultarResumenPanel {
  readonly resumen: ConsultaResumen;
  readonly reloj: Reloj;
}

/** "Hoy" es el día de Colombia: de la medianoche local (inclusive) a la siguiente (excluida). */
export class ConsultarResumenPanel implements ConsultarResumenPanelPuerto {
  constructor(private readonly d: DependenciasConsultarResumenPanel) {}

  async ejecutar(): Promise<ResumenPanelSalida> {
    const ahora = this.d.reloj.ahora();
    const desde = inicioDelDia(ahora);
    const hasta = new Date(desde.getTime() + MILISEGUNDOS_POR_DIA);
    const datos = await this.d.resumen.resumen(desde, hasta);
    const { anio, mes, dia } = aMomentoLocal(ahora);

    return {
      fecha: `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`,
      clientes: { totales: datos.clientesTotales, nuevosHoy: datos.clientesNuevos },
      hoy: { sellos: datos.sellosSumados, visitas: datos.visitas, canjes: datos.canjes },
      canjesTotales: datos.canjesTotales,
      premiosPendientes: datos.premiosPendientes,
      ultimosCanjes: datos.ultimosCanjes,
    };
  }
}
