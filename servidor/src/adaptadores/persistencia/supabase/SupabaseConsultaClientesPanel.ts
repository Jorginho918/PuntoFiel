import type { SupabaseClient } from "@supabase/supabase-js";
import type { ConsultaClientesPanel, FilaClientePanel } from "../../../puertos/salida/ConsultaClientesPanel";
import { comprobar } from "./comprobar";

interface FilaCliente {
  id: string;
  nombre: string;
  telefono: string;
  fecha_autorizacion: string;
  // clientes -> tarjetas (uno a muchos: PostgREST devuelve una lista) -> el último movimiento
  tarjetas: { sellos: number; estado: string; movimientos_sello: { fecha: string }[] }[];
}

const MOVIMIENTOS_DE_LA_TARJETA = "tarjetas.movimientos_sello";

/**
 * Lee la lista de clientes con su tarjeta y su último sello en una sola consulta. El texto ya llega
 * sin símbolos especiales (ver ListarClientesPanel), así que se puede poner dentro del filtro.
 */
export class SupabaseConsultaClientesPanel implements ConsultaClientesPanel {
  constructor(private readonly db: SupabaseClient) {}

  async buscar(texto: string, limite: number): Promise<readonly FilaClientePanel[]> {
    let consulta = this.db
      .from("clientes")
      .select("id, nombre, telefono, fecha_autorizacion, tarjetas(sellos, estado, movimientos_sello(fecha))");
    if (texto !== "") consulta = consulta.or(`nombre.ilike.%${texto}%,telefono.ilike.%${texto}%`);

    const { data, error } = await consulta
      .order("fecha_autorizacion", { ascending: false })
      .order("id")
      .order("fecha", { ascending: false, referencedTable: MOVIMIENTOS_DE_LA_TARJETA })
      .limit(1, { referencedTable: MOVIMIENTOS_DE_LA_TARJETA })
      .limit(limite)
      .returns<FilaCliente[]>();
    comprobar(error, "listar clientes del panel");

    return (data ?? []).map((c) => {
      const tarjeta = c.tarjetas[0];
      const ultimo = tarjeta?.movimientos_sello[0];
      return {
        clienteId: c.id,
        nombre: c.nombre,
        telefono: c.telefono,
        sellos: tarjeta?.sellos ?? 0,
        estado: tarjeta?.estado ?? "sin_tarjeta",
        ultimaVisita: ultimo === undefined ? null : new Date(ultimo.fecha),
        inscritoEn: new Date(c.fecha_autorizacion),
      };
    });
  }
}
