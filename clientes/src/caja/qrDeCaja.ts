import { type ClienteApi, ErrorDeApi } from "../compartido/api";
import { urlDeSello } from "../compartido/enlaces";
import { mensajeDeError } from "../compartido/mensajes";
import { dibujarQR } from "../compartido/qr";
import { milisegundosParaRenovar, segundosRestantes, vencimientoLocal } from "./renovacion";

const REINTENTO_MS = 3_000;
const VIGENCIA_PARA_LA_BARRA_S = 30;
const POCO_TIEMPO_S = 8;

export interface OpcionesQrDeCaja {
  readonly api: ClienteApi;
  readonly clave: string;
  readonly lienzo: HTMLCanvasElement;
  readonly cuenta: HTMLElement;
  readonly barra: HTMLElement;
  readonly aviso: HTMLElement;
  readonly alClaveInvalida: () => void;
}

/**
 * Pide un código nuevo un poco antes de que venza el actual y lo dibuja como QR.
 * Devuelve la función que detiene todo.
 */
export function iniciarQrDeCaja(o: OpcionesQrDeCaja): () => void {
  let detenido = false;
  let vence = new Date(0);
  let esperaDeRenovacion: number | undefined;

  const detener = () => {
    detenido = true;
    window.clearTimeout(esperaDeRenovacion);
    window.clearInterval(cuentaRegresiva);
  };

  async function renovar(): Promise<void> {
    if (detenido) return;
    try {
      const codigo = await o.api.generarCodigo(o.clave);
      const { vence: nuevoVence, desfase } = vencimientoLocal(new Date(codigo.venceEn), new Date());
      vence = nuevoVence;
      await dibujarQR(o.lienzo, urlDeSello(location.origin, codigo.codigo), 360);
      o.aviso.textContent = desfase
        ? "La hora de este dispositivo no coincide con la del servidor. Corrígela en los ajustes de la tablet."
        : "";
      esperaDeRenovacion = window.setTimeout(() => void renovar(), milisegundosParaRenovar(vence, new Date()));
    } catch (error) {
      if (error instanceof ErrorDeApi && error.tipo === "NoAutorizadoError") {
        detener();
        o.alClaveInvalida();
        return;
      }
      o.aviso.textContent = `${mensajeDeError(error)} Reintentando…`;
      esperaDeRenovacion = window.setTimeout(() => void renovar(), REINTENTO_MS);
    }
  }

  function pintarCuenta(): void {
    const s = segundosRestantes(vence, new Date());
    o.cuenta.textContent = `${s} s`;
    o.cuenta.classList.toggle("poco", s <= POCO_TIEMPO_S);
    o.barra.style.width = `${Math.min(100, (s / VIGENCIA_PARA_LA_BARRA_S) * 100)}%`;
  }

  const cuentaRegresiva = window.setInterval(pintarCuenta, 1_000);
  void renovar();
  return detener;
}
