import type { SupabaseClient } from "@supabase/supabase-js";
import type { Canje } from "../../../dominio/Canje";
import type { RepositorioCanjes } from "../../../puertos/salida/RepositorioCanjes";
import { comprobar } from "./comprobar";

export class SupabaseRepositorioCanjes implements RepositorioCanjes {
  constructor(private readonly db: SupabaseClient) {}

  async guardar(canje: Canje): Promise<void> {
    const { error } = await this.db.from("canjes").insert({
      id: canje.id,
      tarjeta_id: canje.tarjetaId,
      recompensa: canje.recompensa,
      fecha: canje.fecha.toISOString(),
    });
    comprobar(error, "guardar canje");
  }
}
