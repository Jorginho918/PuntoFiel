import { ErrorDeApi, ErrorDeRed } from "./api";

const GENERICO = "Algo salió mal. Intenta de nuevo.";

/**
 * Qué se le dice a la persona por cada error del servidor. Es una tabla, no una
 * cadena de `if`: un error nuevo es una fila nueva. Nunca se muestra el texto
 * técnico que manda el servidor.
 */
const MENSAJES_POR_TIPO: Readonly<Record<string, string>> = {
  AutorizacionRequeridaError: "Para crear tu tarjeta debes aceptar el tratamiento de tus datos.",
  DatosClienteInvalidosError: "Revisa tu nombre y tu teléfono.",
  SolicitudInvalidaError: "Faltan datos. Revisa el formulario.",
  CodigoInvalidoError: "Este código ya no sirve. Escanea el QR que está ahora en la caja.",
  NoAutorizadoError: "La clave no es correcta.",
  TarjetaBloqueadaError: "Tu tarjeta está bloqueada. Habla con el negocio.",
  FueraDeHorarioError: "Solo se puede sellar en el horario de atención.",
  TarjetaNoEncontradaError: "No encontramos esta tarjeta.",
  ClienteNoEncontradoError: "No encontramos esta tarjeta.",
  RutaNoEncontradaError: "No encontramos lo que buscabas.",
  PremioNoDisponibleError: "Esta tarjeta todavía no tiene un premio para entregar.",
  ConflictoDeConcurrenciaError: "Se estaba procesando otra operación. Intenta de nuevo.",
  LimiteDiarioError: "Ya llegaste al máximo de sellos de hoy. ¡Vuelve mañana!",
  SelloDemasiadoProntoError: "Acabas de sellar. Espera unos minutos para el siguiente.",
  ErrorInterno: "El servidor tuvo un problema. Intenta en un momento.",
};

/** El aviso que se ve un momento cuando el sello se suma, por ejemplo "+1 sello · llevas 3". */
export function mensajeSelloAgregado(cantidadSumada: number, sellos: number): string {
  return `+${cantidadSumada} ${cantidadSumada === 1 ? "sello" : "sellos"} · llevas ${sellos}`;
}

export function mensajeDeError(error: unknown): string {
  if (error instanceof ErrorDeRed) return "No hay conexión. Revisa tu internet e intenta de nuevo.";
  if (error instanceof ErrorDeApi) return MENSAJES_POR_TIPO[error.tipo] ?? GENERICO;
  return GENERICO;
}
