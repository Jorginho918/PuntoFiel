import { MemoriaRepositorioCanjes } from "../../src/adaptadores/persistencia/MemoriaRepositorioCanjes";
import { MemoriaRepositorioClientes } from "../../src/adaptadores/persistencia/MemoriaRepositorioClientes";
import { MemoriaRepositorioCodigosUsados } from "../../src/adaptadores/persistencia/MemoriaRepositorioCodigosUsados";
import { MemoriaRepositorioMovimientos } from "../../src/adaptadores/persistencia/MemoriaRepositorioMovimientos";
import { MemoriaRepositorioTarjetas } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetas";
import { MemoriaRepositorioTarjetasDigitales } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetasDigitales";
import { RelojSistema } from "../../src/adaptadores/reloj/RelojSistema";
import { contratoRepositorios } from "./repositorios.contrato";

contratoRepositorios("memoria", async () => ({
  tarjetas: new MemoriaRepositorioTarjetas(),
  clientes: new MemoriaRepositorioClientes(),
  movimientos: new MemoriaRepositorioMovimientos(),
  canjes: new MemoriaRepositorioCanjes(),
  digitales: new MemoriaRepositorioTarjetasDigitales(),
  usados: new MemoriaRepositorioCodigosUsados(new RelojSistema()),
}));
