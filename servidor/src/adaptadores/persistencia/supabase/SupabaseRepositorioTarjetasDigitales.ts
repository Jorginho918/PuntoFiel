import type { SupabaseClient } from "@supabase/supabase-js";
import type { RepositorioTarjetasDigitales } from "../../../puertos/salida/RepositorioTarjetasDigitales";
import { comprobar } from "./comprobar";

export class SupabaseRepositorioTarjetasDigitales implements RepositorioTarjetasDigitales {
  constructor(private readonly db: SupabaseClient) {}

  async guardar(tarjetaId: string, tipo: string): Promise<void> {
    const { error } = await this.db
      .from("tarjetas_digitales")
      .upsert({ tarjeta_id: tarjetaId, tipo }, { onConflict: "tarjeta_id" });
    comprobar(error, "guardar tarjeta digital");
  }

  async buscarTipo(tarjetaId: string): Promise<string | null> {
    const { data, error } = await this.db
      .from("tarjetas_digitales")
      .select("tipo")
      .eq("tarjeta_id", tarjetaId)
      .maybeSingle<{ tipo: string }>();
    comprobar(error, "buscar tarjeta digital");
    return data?.tipo ?? null;
  }
}
