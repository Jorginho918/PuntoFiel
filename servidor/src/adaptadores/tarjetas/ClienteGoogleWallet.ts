/** Objeto de lealtad tal como lo define la API de Google Wallet (el "adaptado"). */
export interface ObjetoLealtadGoogle {
  readonly id: string;
  readonly classId: string;
  readonly state: "ACTIVE" | "INACTIVE" | "COMPLETED" | "EXPIRED";
  readonly accountId: string;
  readonly accountName: string;
  readonly loyaltyPoints: { readonly label: string; readonly balance: { readonly int: number } };
  readonly textModulesData: readonly { readonly header: string; readonly body: string }[];
  readonly barcode: { readonly type: "QR_CODE"; readonly value: string };
}

/**
 * Lo mínimo que necesitamos de la API REST de Google. El día 7 se implementa
 * con HTTP real; mientras tanto las pruebas usan un doble.
 */
export interface ClienteGoogleWallet {
  crearObjeto(objeto: ObjetoLealtadGoogle): Promise<void>;
  actualizarObjeto(id: string, cambios: Partial<ObjetoLealtadGoogle>): Promise<void>;
  /** Enlace "Agregar a Google Wallet" (en la API real, un JWT firmado). */
  enlaceGuardar(objeto: ObjetoLealtadGoogle): string;
}
