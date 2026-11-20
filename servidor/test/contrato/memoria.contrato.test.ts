import { MemoriaRepositorioClientes } from "../../src/adaptadores/persistencia/MemoriaRepositorioClientes";
import { MemoriaRepositorioTarjetas } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetas";
import { contratoRepositorios } from "./repositorios.contrato";

contratoRepositorios("memoria", async () => ({
  tarjetas: new MemoriaRepositorioTarjetas(),
  clientes: new MemoriaRepositorioClientes(),
}));
