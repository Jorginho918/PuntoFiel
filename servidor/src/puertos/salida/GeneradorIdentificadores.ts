/** El dominio no inventa identificadores (no es puro): los pide a este puerto. */
export interface GeneradorIdentificadores {
  nuevoId(): string;
  /** Token opaco e impredecible de la tarjeta. */
  nuevoToken(): string;
}
