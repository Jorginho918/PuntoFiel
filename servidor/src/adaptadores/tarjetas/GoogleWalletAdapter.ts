import type { Cliente } from "../../dominio/Cliente";
import type { Tarjeta } from "../../dominio/Tarjeta";
import type { ClienteGoogleWallet, ObjetoLealtadGoogle } from "./ClienteGoogleWallet";

/**
 * Adapter: traduce nuestras clases (Tarjeta, Cliente) al formato de Google.
 * Ninguna clase del dominio o de aplicación conoce el formato `loyaltyObject`.
 */
export class GoogleWalletAdapter {
  constructor(
    private readonly google: ClienteGoogleWallet,
    private readonly emisorId: string,
    private readonly claseId: string,
  ) {}

  /** Crea la tarjeta en Google y devuelve el enlace "Agregar a Google Wallet". */
  async emitir(tarjeta: Tarjeta, cliente: Cliente): Promise<string> {
    const objeto: ObjetoLealtadGoogle = {
      id: this.idObjeto(tarjeta),
      classId: this.claseId,
      state: "ACTIVE",
      accountId: tarjeta.id,
      accountName: cliente.nombre,
      ...this.camposVariables(tarjeta),
      barcode: { type: "QR_CODE", value: tarjeta.token },
    };
    await this.google.crearObjeto(objeto);
    return this.google.enlaceGuardar(objeto);
  }

  /** Refleja los sellos y el estado actuales en la tarjeta que ya está en Google. */
  async actualizar(tarjeta: Tarjeta): Promise<void> {
    await this.google.actualizarObjeto(this.idObjeto(tarjeta), this.camposVariables(tarjeta));
  }

  private idObjeto(tarjeta: Tarjeta): string {
    return `${this.emisorId}.${tarjeta.id}`;
  }

  /** El nombre del estado se muestra como texto: no se mapea estado por estado. */
  private camposVariables(tarjeta: Tarjeta): Pick<ObjetoLealtadGoogle, "loyaltyPoints" | "textModulesData"> {
    return {
      loyaltyPoints: { label: "Sellos", balance: { int: tarjeta.sellos } },
      textModulesData: [{ header: "Estado", body: tarjeta.estado.nombre }],
    };
  }
}
