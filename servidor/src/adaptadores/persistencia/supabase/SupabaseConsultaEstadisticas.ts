import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import type { CifrasPeriodo, ConsultaEstadisticas, PeriodoPedido } from "../../../puertos/salida/ConsultaEstadisticas";
import { comprobar } from "./comprobar";

/** Supabase entrega como máximo 1000 filas por consulta: se pide por páginas hasta traerlo todo. */
const TAMANO_PAGINA = 1000;

type Pagina<T> = PromiseLike<{ data: T[] | null; error: PostgrestError | null }>;

/**
 * Trae las filas del rango completo con 3 consultas (sellos, canjes, clientes) y las reparte
 * por periodo aquí, en vez de hacer 4 consultas por cada día.
 */
export class SupabaseConsultaEstadisticas implements ConsultaEstadisticas {
  constructor(private readonly db: SupabaseClient) {}

  async porPeriodo(periodos: readonly PeriodoPedido[]): Promise<readonly CifrasPeriodo[]> {
    if (periodos.length === 0) return [];
    const desde = new Date(Math.min(...periodos.map((p) => p.desde.getTime()))).toISOString();
    const hasta = new Date(Math.max(...periodos.map((p) => p.hasta.getTime()))).toISOString();

    const [movimientos, canjes, clientes] = await Promise.all([
      this.leerTodo<{ cantidad: number; fecha: string }>("sumar sellos", (de, a) =>
        this.db.from("movimientos_sello").select("cantidad, fecha").gte("fecha", desde).lt("fecha", hasta).order("fecha").range(de, a),
      ),
      this.leerTodo<{ fecha: string }>("contar canjes", (de, a) =>
        this.db.from("canjes").select("fecha").gte("fecha", desde).lt("fecha", hasta).order("fecha").range(de, a),
      ),
      this.leerTodo<{ fecha_autorizacion: string }>("contar clientes nuevos", (de, a) =>
        this.db
          .from("clientes")
          .select("fecha_autorizacion")
          .gte("fecha_autorizacion", desde)
          .lt("fecha_autorizacion", hasta)
          .order("fecha_autorizacion")
          .range(de, a),
      ),
    ]);

    return periodos.map(({ desde: d, hasta: h }) => {
      const dentro = (texto: string) => {
        const t = new Date(texto).getTime();
        return t >= d.getTime() && t < h.getTime();
      };
      const sellos = movimientos.filter((m) => dentro(m.fecha));
      return {
        sellos: sellos.reduce((suma, m) => suma + m.cantidad, 0),
        visitas: sellos.length,
        canjes: canjes.filter((k) => dentro(k.fecha)).length,
        clientesNuevos: clientes.filter((c) => dentro(c.fecha_autorizacion)).length,
      };
    });
  }

  private async leerTodo<T>(operacion: string, pedirPagina: (de: number, a: number) => Pagina<T>): Promise<T[]> {
    const todas: T[] = [];
    for (let de = 0; ; de += TAMANO_PAGINA) {
      const { data, error } = await pedirPagina(de, de + TAMANO_PAGINA - 1);
      comprobar(error, operacion);
      const filas = data ?? [];
      todas.push(...filas);
      if (filas.length < TAMANO_PAGINA) return todas;
    }
  }
}
