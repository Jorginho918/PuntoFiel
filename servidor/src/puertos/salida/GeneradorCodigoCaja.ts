export interface CodigoDeCaja {
  /** Texto que se dibuja como QR en la tablet de la caja. */
  readonly codigo: string;
  readonly venceEn: Date;
}

export interface GeneradorCodigoCaja {
  generar(): Promise<CodigoDeCaja>;
}
