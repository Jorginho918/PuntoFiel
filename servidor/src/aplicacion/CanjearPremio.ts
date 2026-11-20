import { Canje } from "../dominio/Canje";
import { TarjetaNoEncontradaError } from "../dominio/errores";
import { PremioCanjeado } from "../dominio/eventos";
import type { Recompensa } from "../dominio/Recompensa";
import type {
  CanjearPremioEntrada,
  CanjearPremioPuerto,
  CanjearPremioSalida,
} from "../puertos/entrada/CanjearPremioPuerto";
import type { GeneradorIdentificadores } from "../puertos/salida/GeneradorIdentificadores";
import type { PublicadorEventos } from "../puertos/salida/PublicadorEventos";
import type { Reloj } from "../puertos/salida/Reloj";
import type { RepositorioCanjes } from "../puertos/salida/RepositorioCanjes";
import type { RepositorioTarjetas } from "../puertos/salida/RepositorioTarjetas";

export interface DependenciasCanjearPremio {
  readonly tarjetas: RepositorioTarjetas;
  readonly canjes: RepositorioCanjes;
  /** Premio vigente del negocio; se inyecta en main.ts. */
  readonly recompensa: Recompensa;
  readonly reloj: Reloj;
  readonly publicador: PublicadorEventos;
  readonly generador: GeneradorIdentificadores;
}

/** El estado de la tarjeta decide si se puede canjear; aquí solo se orquesta. */
export class CanjearPremio implements CanjearPremioPuerto {
  constructor(private readonly d: DependenciasCanjearPremio) {}

  async ejecutar(entrada: CanjearPremioEntrada): Promise<CanjearPremioSalida> {
    const tarjeta = await this.d.tarjetas.buscarPorId(entrada.tarjetaId);
    if (tarjeta === null) throw new TarjetaNoEncontradaError(entrada.tarjetaId);

    tarjeta.canjear(); // lanza si está bloqueada o no tiene premio

    const ahora = this.d.reloj.ahora();
    const entregado = this.d.recompensa.descripcion();

    await this.d.tarjetas.guardar(tarjeta);
    await this.d.canjes.guardar(new Canje(this.d.generador.nuevoId(), tarjeta.id, entregado, ahora));
    await this.d.publicador.publicar(
      new PremioCanjeado(tarjeta.id, tarjeta.clienteId, entregado, tarjeta.sellos, ahora),
    );

    return {
      tarjetaId: tarjeta.id,
      recompensa: entregado,
      sellosRestantes: tarjeta.sellos,
      estado: tarjeta.estado.nombre,
    };
  }
}
