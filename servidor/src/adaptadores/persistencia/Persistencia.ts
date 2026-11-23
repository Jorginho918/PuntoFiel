import type { ConsultaClientesPanel } from "../../puertos/salida/ConsultaClientesPanel";
import type { ConsultaEstadisticas } from "../../puertos/salida/ConsultaEstadisticas";
import type { ConsultaResumen } from "../../puertos/salida/ConsultaResumen";
import type { RepositorioCanjes } from "../../puertos/salida/RepositorioCanjes";
import type { RepositorioClientes } from "../../puertos/salida/RepositorioClientes";
import type { RepositorioCodigosUsados } from "../../puertos/salida/RepositorioCodigosUsados";
import type { RepositorioMovimientos } from "../../puertos/salida/RepositorioMovimientos";
import type { RepositorioTarjetas } from "../../puertos/salida/RepositorioTarjetas";
import type { RepositorioTarjetasDigitales } from "../../puertos/salida/RepositorioTarjetasDigitales";

/** Todo lo que se guarda, en un paquete: memoria y Supabase entregan el mismo. */
export interface Persistencia {
  readonly tarjetas: RepositorioTarjetas;
  readonly clientes: RepositorioClientes;
  readonly movimientos: RepositorioMovimientos;
  readonly canjes: RepositorioCanjes;
  readonly digitales: RepositorioTarjetasDigitales;
  readonly usados: RepositorioCodigosUsados;
  /** Lectura para el panel del dueño. */
  readonly resumen: ConsultaResumen;
  /** Lectura de los últimos días para el panel del dueño. */
  readonly estadisticas: ConsultaEstadisticas;
  /** Lista de clientes para el panel del dueño. */
  readonly clientesPanel: ConsultaClientesPanel;
}
