import jsQR from "jsqr";

const LADO_MAXIMO = 640;
const PAUSA_ENTRE_CUADROS_MS = 120;

export interface Escaner {
  detener(): void;
}

/** La cámara no está disponible (sin permiso, sin HTTPS o sin cámara). */
export class CamaraNoDisponibleError extends Error {
  constructor() {
    super("No se pudo usar la cámara");
    this.name = "CamaraNoDisponibleError";
  }
}

/**
 * Abre la cámara trasera y busca un QR en cada cuadro con jsQR (funciona en cualquier
 * navegador). Al leer uno, llama a `alLeer` y se detiene.
 */
export async function iniciarEscaner(video: HTMLVideoElement, alLeer: (texto: string) => void): Promise<Escaner> {
  if (!navigator.mediaDevices?.getUserMedia) throw new CamaraNoDisponibleError();

  let flujo: MediaStream;
  try {
    flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
  } catch {
    throw new CamaraNoDisponibleError();
  }

  video.srcObject = flujo;
  video.setAttribute("playsinline", "");
  await video.play();

  const lienzo = document.createElement("canvas");
  const contexto = lienzo.getContext("2d", { willReadFrequently: true });
  let activo = true;

  const detener = () => {
    activo = false;
    flujo.getTracks().forEach((pista) => pista.stop());
    video.srcObject = null;
  };

  const mirar = () => {
    if (!activo) return;
    if (contexto !== null && video.videoWidth > 0) {
      const escala = Math.min(1, LADO_MAXIMO / Math.max(video.videoWidth, video.videoHeight));
      lienzo.width = Math.round(video.videoWidth * escala);
      lienzo.height = Math.round(video.videoHeight * escala);
      contexto.drawImage(video, 0, 0, lienzo.width, lienzo.height);
      const imagen = contexto.getImageData(0, 0, lienzo.width, lienzo.height);
      const qr = jsQR(imagen.data, imagen.width, imagen.height, { inversionAttempts: "dontInvert" });
      if (qr !== null && qr.data !== "") {
        detener();
        alLeer(qr.data);
        return;
      }
    }
    window.setTimeout(mirar, PAUSA_ENTRE_CUADROS_MS);
  };
  mirar();

  return { detener };
}
