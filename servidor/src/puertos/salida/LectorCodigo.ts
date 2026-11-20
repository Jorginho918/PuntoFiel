export interface LecturaCodigo {
  /** De dónde vino el sello, para el historial (ej. "qr_dinamico"). */
  readonly origen: string;
  /** Identifica el código para que no se use dos veces. */
  readonly identificador: string;
  /** Hasta cuándo se necesita recordar que fue usado. */
  readonly venceEn: Date;
}

/** Validar y gastar un código son dos pasos: el sello solo gasta el código si es válido. */
export interface LectorCodigo {
  /** Revisa firma y vencimiento sin gastar el código. Lanza CodigoInvalidoError si no sirve. */
  verificar(codigo: string): Promise<LecturaCodigo>;

  /** Marca el código como usado. Lanza CodigoInvalidoError si otro ya lo usó. */
  consumir(lectura: LecturaCodigo): Promise<void>;
}
