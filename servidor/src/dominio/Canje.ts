/** Registro de cada premio entregado. Guarda la descripción tal como se entregó. */
export class Canje {
  constructor(
    readonly id: string,
    readonly tarjetaId: string,
    readonly recompensa: string,
    readonly fecha: Date,
  ) {}
}
