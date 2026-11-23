import { MemoriaConsultaClientesPanel } from "../../src/adaptadores/persistencia/MemoriaConsultaClientesPanel";
import { MemoriaConsultaEstadisticas } from "../../src/adaptadores/persistencia/MemoriaConsultaEstadisticas";
import { MemoriaConsultaResumen } from "../../src/adaptadores/persistencia/MemoriaConsultaResumen";
import { MemoriaRepositorioCanjes } from "../../src/adaptadores/persistencia/MemoriaRepositorioCanjes";
import { MemoriaRepositorioClientes } from "../../src/adaptadores/persistencia/MemoriaRepositorioClientes";
import { MemoriaRepositorioCodigosUsados } from "../../src/adaptadores/persistencia/MemoriaRepositorioCodigosUsados";
import { MemoriaRepositorioMovimientos } from "../../src/adaptadores/persistencia/MemoriaRepositorioMovimientos";
import { MemoriaRepositorioTarjetas } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetas";
import { MemoriaRepositorioTarjetasDigitales } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetasDigitales";
import { RelojSistema } from "../../src/adaptadores/reloj/RelojSistema";
import { contratoRepositorios } from "./repositorios.contrato";

contratoRepositorios("memoria", async () => {
  const tarjetas = new MemoriaRepositorioTarjetas();
  const clientes = new MemoriaRepositorioClientes();
  const movimientos = new MemoriaRepositorioMovimientos();
  const canjes = new MemoriaRepositorioCanjes();
  return {
    tarjetas,
    clientes,
    movimientos,
    canjes,
    digitales: new MemoriaRepositorioTarjetasDigitales(),
    usados: new MemoriaRepositorioCodigosUsados(new RelojSistema()),
    resumen: new MemoriaConsultaResumen({ clientes, tarjetas, movimientos, canjes }),
    estadisticas: new MemoriaConsultaEstadisticas({ clientes, movimientos, canjes }),
    clientesPanel: new MemoriaConsultaClientesPanel({ clientes, tarjetas, movimientos }),
  };
});
