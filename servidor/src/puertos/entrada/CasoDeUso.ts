/** Puerto de entrada genérico: lo que los controladores llaman. */
export interface CasoDeUso<Entrada, Salida> {
  ejecutar(entrada: Entrada): Promise<Salida>;
}
