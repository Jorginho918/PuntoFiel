/** Recuerda qué códigos de uso único ya se gastaron. */
export interface RepositorioCodigosUsados {
  /**
   * Marca el código como usado de forma atómica.
   * @returns true si era la primera vez; false si ya estaba usado
   */
  marcarUsado(identificador: string, venceEn: Date): Promise<boolean>;
}
