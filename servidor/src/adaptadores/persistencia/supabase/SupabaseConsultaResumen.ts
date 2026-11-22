import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import type { ConsultaResumen, DatosResumen } from "../../../puertos/salida/ConsultaResumen";
import { comprobar } from "./comprobar";

interface FilaUltimoCanje {
  recompensa: string;
  fecha: string;
  // canjes -> tarjetas -> clientes (relaciones muchos-a-uno: PostgREST devuelve un objeto)
  tarjetas: { clientes: { nombre: string } | null } | null;
}

type ConteoPendiente = PromiseLike<{ count: number | null; error: PostgrestError | null }>;

/**
 * Lee el resumen del dueño directamente de las tablas. Los sellos de un día se suman aquí
 * (un negocio pequeño registra decenas de sellos al día, muy por debajo del tope de 1000
 * filas por consulta de Supabase); si hiciera falta más, se movería a una función SQL.
 */
export class SupabaseConsultaResumen implements ConsultaResumen {
  constructor(private readonly db: SupabaseClient) {}

  async resumen(desde: Date, hasta: Date): Promise<DatosResumen> {
    const d = desde.toISOString();
    const h = hasta.toISOString();
    const solo = { count: "exact", head: true } as const;

    const [clientesTotales, clientesNuevos, canjes, canjesTotales, premiosPendientes, movimientos, ultimos] =
      await Promise.all([
        this.contar(this.db.from("clientes").select("id", solo), "contar clientes"),
        this.contar(
          this.db.from("clientes").select("id", solo).gte("fecha_autorizacion", d).lt("fecha_autorizacion", h),
          "contar clientes nuevos",
        ),
        this.contar(this.db.from("canjes").select("id", solo).gte("fecha", d).lt("fecha", h), "contar canjes del periodo"),
        this.contar(this.db.from("canjes").select("id", solo), "contar canjes"),
        this.contar(
          this.db.from("tarjetas").select("id", solo).eq("estado", "premio_disponible"),
          "contar premios pendientes",
        ),
        this.db.from("movimientos_sello").select("cantidad").gte("fecha", d).lt("fecha", h).returns<{ cantidad: number }[]>(),
        this.db
          .from("canjes")
          .select("recompensa, fecha, tarjetas(clientes(nombre))")
          .order("fecha", { ascending: false })
          .limit(10)
          .returns<FilaUltimoCanje[]>(),
      ]);

    comprobar(movimientos.error, "sumar sellos del periodo");
    comprobar(ultimos.error, "listar últimos canjes");
    const filas = movimientos.data ?? [];

    return {
      clientesTotales,
      clientesNuevos,
      sellosSumados: filas.reduce((suma, f) => suma + f.cantidad, 0),
      visitas: filas.length,
      canjes,
      canjesTotales,
      premiosPendientes,
      ultimosCanjes: (ultimos.data ?? []).map((f) => ({
        nombreCliente: f.tarjetas?.clientes?.nombre ?? "(cliente eliminado)",
        recompensa: f.recompensa,
        fecha: new Date(f.fecha),
      })),
    };
  }

  private async contar(consulta: ConteoPendiente, operacion: string): Promise<number> {
    const { count, error } = await consulta;
    comprobar(error, operacion);
    return count ?? 0;
  }
}
