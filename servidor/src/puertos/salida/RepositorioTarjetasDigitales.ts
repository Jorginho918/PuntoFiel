/** Recuerda qué tipo de tarjeta digital (pwa, google_wallet...) tiene cada tarjeta. */
export interface RepositorioTarjetasDigitales {
  guardar(tarjetaId: string, tipo: string): Promise<void>;
  buscarTipo(tarjetaId: string): Promise<string | null>;
}
