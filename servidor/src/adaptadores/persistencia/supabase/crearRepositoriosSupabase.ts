import type { SupabaseClient } from "@supabase/supabase-js";
import type { Persistencia } from "../Persistencia";
import { SupabaseConsultaClientesPanel } from "./SupabaseConsultaClientesPanel";
import { SupabaseConsultaEstadisticas } from "./SupabaseConsultaEstadisticas";
import { SupabaseConsultaResumen } from "./SupabaseConsultaResumen";
import { SupabaseRepositorioCanjes } from "./SupabaseRepositorioCanjes";
import { SupabaseRepositorioClientes } from "./SupabaseRepositorioClientes";
import { SupabaseRepositorioCodigosUsados } from "./SupabaseRepositorioCodigosUsados";
import { SupabaseRepositorioMovimientos } from "./SupabaseRepositorioMovimientos";
import { SupabaseRepositorioTarjetas } from "./SupabaseRepositorioTarjetas";
import { SupabaseRepositorioTarjetasDigitales } from "./SupabaseRepositorioTarjetasDigitales";

export function crearRepositoriosSupabase(db: SupabaseClient): Persistencia {
  return {
    tarjetas: new SupabaseRepositorioTarjetas(db),
    clientes: new SupabaseRepositorioClientes(db),
    movimientos: new SupabaseRepositorioMovimientos(db),
    canjes: new SupabaseRepositorioCanjes(db),
    digitales: new SupabaseRepositorioTarjetasDigitales(db),
    usados: new SupabaseRepositorioCodigosUsados(db),
    resumen: new SupabaseConsultaResumen(db),
    estadisticas: new SupabaseConsultaEstadisticas(db),
    clientesPanel: new SupabaseConsultaClientesPanel(db),
  };
}
