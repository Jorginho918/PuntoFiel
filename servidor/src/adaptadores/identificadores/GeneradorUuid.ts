import { randomBytes, randomUUID } from "node:crypto";
import type { GeneradorIdentificadores } from "../../puertos/salida/GeneradorIdentificadores";

export class GeneradorUuid implements GeneradorIdentificadores {
  nuevoId(): string {
    return randomUUID();
  }

  /** 24 bytes aleatorios (192 bits) en base64url: 32 caracteres seguros para una URL. */
  nuevoToken(): string {
    return randomBytes(24).toString("base64url");
  }
}
