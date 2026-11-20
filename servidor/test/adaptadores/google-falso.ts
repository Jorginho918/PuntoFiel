import type {
  ClienteGoogleWallet,
  ObjetoLealtadGoogle,
} from "../../src/adaptadores/tarjetas/ClienteGoogleWallet";

/** Doble de la API de Google: anota lo recibido y puede simular una caída. */
export class ClienteGoogleWalletFalso implements ClienteGoogleWallet {
  readonly creados: ObjetoLealtadGoogle[] = [];
  readonly actualizaciones: { id: string; cambios: Partial<ObjetoLealtadGoogle> }[] = [];
  caido = false;

  async crearObjeto(objeto: ObjetoLealtadGoogle): Promise<void> {
    this.creados.push(objeto);
  }

  async actualizarObjeto(id: string, cambios: Partial<ObjetoLealtadGoogle>): Promise<void> {
    if (this.caido) throw new Error("Google no responde");
    this.actualizaciones.push({ id, cambios });
  }

  enlaceGuardar(objeto: ObjetoLealtadGoogle): string {
    return `https://pay.google.com/gp/v/save/${objeto.id}`;
  }
}
