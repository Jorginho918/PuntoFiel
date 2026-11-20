import type { SupabaseClient } from "@supabase/supabase-js";
import type { RepositorioCodigosUsados } from "../../../puertos/salida/RepositorioCodigosUsados";
import { comprobar } from "./comprobar";

/** Código de Postgres para "violación de clave única". */
const CLAVE_DUPLICADA = "23505";

/** La clave primaria hace atómico el "primero que llega gana", incluso con varios servidores. */
export class SupabaseRepositorioCodigosUsados implements RepositorioCodigosUsados {
  constructor(private readonly db: SupabaseClient) {}

  async marcarUsado(identificador: string, venceEn: Date): Promise<boolean> {
    const { error } = await this.db
      .from("codigos_usados")
      .insert({ identificador, vence_en: venceEn.toISOString() });
    if (error?.code === CLAVE_DUPLICADA) return false;
    comprobar(error, "marcar código usado");
    return true;
  }
}
