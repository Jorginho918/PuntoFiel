import type { Canje } from "../../dominio/Canje";

export interface RepositorioCanjes {
  guardar(canje: Canje): Promise<void>;
}
