import type { CasoDeUso } from "./CasoDeUso";

export interface CanjearPremioEntrada {
  /** Token secreto de la tarjeta (el cajero lo escanea del celular del cliente). */
  readonly token: string;
}

export interface CanjearPremioSalida {
  readonly tarjetaId: string;
  /** Descripción del premio entregado. */
  readonly recompensa: string;
  readonly sellosRestantes: number;
  readonly estado: string;
}

export type CanjearPremioPuerto = CasoDeUso<CanjearPremioEntrada, CanjearPremioSalida>;
