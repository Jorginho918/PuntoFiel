/** Errores propios de HTTP: no son del negocio, así que viven en el adaptador. */

export class SolicitudInvalidaError extends Error {
  constructor(motivo: string) {
    super(`Solicitud inválida: ${motivo}`);
    this.name = "SolicitudInvalidaError";
  }
}

export class NoAutorizadoError extends Error {
  constructor() {
    super("Falta la clave o es incorrecta");
    this.name = "NoAutorizadoError";
  }
}

export class RutaNoEncontradaError extends Error {
  constructor() {
    super("La ruta no existe");
    this.name = "RutaNoEncontradaError";
  }
}
