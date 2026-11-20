export interface LecturaCodigo {
  /** De dónde vino el sello, para el historial (ej. "qr_dinamico"). */
  readonly origen: string;
}

export interface LectorCodigo {
  /** Valida el código escaneado. Lanza CodigoInvalidoError si no sirve. */
  verificar(codigo: string): Promise<LecturaCodigo>;
}
