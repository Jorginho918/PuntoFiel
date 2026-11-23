import { aMomentoLocal, inicioDelDia, MILISEGUNDOS_POR_DIA } from "../dominio/MomentoLocal";
import type {
  ConsultarEstadisticasPanelPuerto,
  DiaEstadistica,
  EstadisticasPanelSalida,
} from "../puertos/entrada/ConsultarEstadisticasPanelPuerto";
import type { CifrasPeriodo, ConsultaEstadisticas, PeriodoPedido } from "../puertos/salida/ConsultaEstadisticas";
import type { Reloj } from "../puertos/salida/Reloj";

const DIAS_A_MOSTRAR = 7;

export interface DependenciasConsultarEstadisticasPanel {
  readonly estadisticas: ConsultaEstadisticas;
  readonly reloj: Reloj;
}

/** Los últimos 7 días de Colombia (el de hoy incluido), uno por uno, del más antiguo al más nuevo. */
export class ConsultarEstadisticasPanel implements ConsultarEstadisticasPanelPuerto {
  constructor(private readonly d: DependenciasConsultarEstadisticasPanel) {}

  async ejecutar(): Promise<EstadisticasPanelSalida> {
    const inicioDeHoy = inicioDelDia(this.d.reloj.ahora());
    const periodos: PeriodoPedido[] = Array.from({ length: DIAS_A_MOSTRAR }, (_, i) => {
      const desde = new Date(inicioDeHoy.getTime() - (DIAS_A_MOSTRAR - 1 - i) * MILISEGUNDOS_POR_DIA);
      return { desde, hasta: new Date(desde.getTime() + MILISEGUNDOS_POR_DIA) };
    });

    const cifras = await this.d.estadisticas.porPeriodo(periodos);
    const dias: DiaEstadistica[] = periodos.map((p, i) => ({
      fecha: aTexto(p.desde),
      sellos: cifras[i]?.sellos ?? 0,
      visitas: cifras[i]?.visitas ?? 0,
      canjes: cifras[i]?.canjes ?? 0,
      clientesNuevos: cifras[i]?.clientesNuevos ?? 0,
    }));

    return { dias, totales: sumar(dias) };
  }
}

function aTexto(inicioDeDia: Date): string {
  const { anio, mes, dia } = aMomentoLocal(inicioDeDia);
  return `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

function sumar(dias: readonly CifrasPeriodo[]): CifrasPeriodo {
  return dias.reduce(
    (t, d) => ({
      sellos: t.sellos + d.sellos,
      visitas: t.visitas + d.visitas,
      canjes: t.canjes + d.canjes,
      clientesNuevos: t.clientesNuevos + d.clientesNuevos,
    }),
    { sellos: 0, visitas: 0, canjes: 0, clientesNuevos: 0 },
  );
}
