export interface ComprobanteDeReserva {
  /** Texto firmado que se entrega en lugar del código de la caja: sirve para un solo sello. */
  readonly comprobante: string;
  /** Hasta cuándo se puede usar. */
  readonly venceEn: Date;
}

/**
 * Aparta un código de la caja para un cliente que todavía no tiene tarjeta: gasta el código (nadie más
 * lo puede usar) y entrega un comprobante que dura más tiempo, lo suficiente para llenar el formulario.
 * Lanza CodigoInvalidoError si el código no sirve (vencido, falso o ya usado).
 */
export interface ReservadorCodigo {
  reservar(codigo: string): Promise<ComprobanteDeReserva>;
}
