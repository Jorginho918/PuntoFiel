import { toCanvas } from "qrcode";

/** Dibuja un QR de alto contraste (oscuro sobre blanco) para que cualquier cámara lo lea. */
export async function dibujarQR(canvas: HTMLCanvasElement, texto: string, ancho = 260): Promise<void> {
  await toCanvas(canvas, texto, {
    width: ancho,
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#2b1d14", light: "#ffffff" },
  });
}
