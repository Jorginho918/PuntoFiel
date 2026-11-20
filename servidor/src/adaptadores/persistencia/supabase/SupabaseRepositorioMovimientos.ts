import type { SupabaseClient } from "@supabase/supabase-js";
import { MovimientoSello } from "../../../dominio/MovimientoSello";
import type { RepositorioMovimientos } from "../../../puertos/salida/RepositorioMovimientos";
import { comprobar } from "./comprobar";

interface FilaMovimiento {
  id: string;
  tarjeta_id: string;
  cantidad: number;
  fecha: string;
  origen: string;
}

export class SupabaseRepositorioMovimientos implements RepositorioMovimientos {
  constructor(private readonly db: SupabaseClient) {}

  async guardar(m: MovimientoSello): Promise<void> {
    const { error } = await this.db.from("movimientos_sello").insert({
      id: m.id,
      tarjeta_id: m.tarjetaId,
      cantidad: m.cantidad,
      fecha: m.fecha.toISOString(),
      origen: m.origen,
    });
    comprobar(error, "guardar movimiento");
  }

  async listarPorTarjeta(tarjetaId: string): Promise<MovimientoSello[]> {
    const { data, error } = await this.db
      .from("movimientos_sello")
      .select("*")
      .eq("tarjeta_id", tarjetaId)
      .order("fecha", { ascending: true })
      .returns<FilaMovimiento[]>();
    comprobar(error, "listar movimientos");
    return (data ?? []).map((f) => new MovimientoSello(f.id, f.tarjeta_id, f.cantidad, new Date(f.fecha), f.origen));
  }
}
