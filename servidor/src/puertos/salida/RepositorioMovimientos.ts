import type { MovimientoSello } from "../../dominio/MovimientoSello";

export interface RepositorioMovimientos {
  guardar(movimiento: MovimientoSello): Promise<void>;
  listarPorTarjeta(tarjetaId: string): Promise<MovimientoSello[]>;
}
