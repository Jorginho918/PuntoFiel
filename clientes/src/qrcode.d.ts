// `qrcode` no trae tipos y no instalamos @types/qrcode: se declara solo lo que se usa.
declare module "qrcode" {
  export interface OpcionesQR {
    width?: number;
    margin?: number;
    errorCorrectionLevel?: "L" | "M" | "Q" | "H";
    color?: { dark?: string; light?: string };
  }
  export function toCanvas(canvas: HTMLCanvasElement, texto: string, opciones?: OpcionesQR): Promise<void>;
}
