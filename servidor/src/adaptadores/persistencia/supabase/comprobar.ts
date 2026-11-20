import type { PostgrestError } from "@supabase/supabase-js";

/** Convierte un error de Supabase en una excepción. El detalle se registra; al cliente solo llega un 500 genérico. */
export function comprobar(error: PostgrestError | null, operacion: string): void {
  if (error !== null) throw new Error(`Supabase (${operacion}): ${error.message}`);
}
