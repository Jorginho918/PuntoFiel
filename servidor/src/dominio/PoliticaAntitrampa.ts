import { FueraDeHorarioError, LimiteDiarioError, SelloDemasiadoProntoError } from "./errores";
import { aMomentoLocal, mismoDia } from "./MomentoLocal";
import type { MovimientoSello } from "./MovimientoSello";

export interface LimitesAntitrampa {
  readonly minutosEntreSellos: number;
  readonly maxSellosPorDia: number;
  /** Hora local en que abre (incluida). */
  readonly horaApertura: number;
  /** Hora local en que cierra (excluida). */
  readonly horaCierre: number;
}

/** Reglas antitrampa: horario, máximo por día e intervalo mínimo entre sellos. */
export class PoliticaAntitrampa {
  constructor(private readonly limites: LimitesAntitrampa) {}

  /** Lanza un error de dominio si sellar ahora no está permitido. */
  verificar(historial: readonly MovimientoSello[], ahora: Date): void {
    const hoy = aMomentoLocal(ahora);

    if (hoy.hora < this.limites.horaApertura || hoy.hora >= this.limites.horaCierre) {
      throw new FueraDeHorarioError();
    }

    const deHoy = historial.filter((m) => mismoDia(aMomentoLocal(m.fecha), hoy));
    if (deHoy.length >= this.limites.maxSellosPorDia) {
      throw new LimiteDiarioError(this.limites.maxSellosPorDia);
    }

    // Sin historial, el máximo es -Infinity y la diferencia es Infinity: no bloquea.
    const ultimo = Math.max(...historial.map((m) => m.fecha.getTime()));
    const esperaMs = this.limites.minutosEntreSellos * 60_000;
    if (ahora.getTime() - ultimo < esperaMs) {
      throw new SelloDemasiadoProntoError(this.limites.minutosEntreSellos);
    }
  }
}
