/** Donde se anotan los fallos que no deben tumbar al cliente (ej. un observador caído). */
export interface RegistroErrores {
  registrar(origen: string, error: unknown): void;
}
