export abstract class ErrorDeDominio extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = new.target.name;
  }
}

/** Se lanza al sellar o canjear una tarjeta bloqueada. */
export class TarjetaBloqueadaError extends ErrorDeDominio {
  constructor() {
    super("La tarjeta está bloqueada");
  }
}

/** Se lanza al crear un cliente con datos que no cumplen las reglas de negocio. */
export class DatosClienteInvalidosError extends ErrorDeDominio {
  constructor(motivo: string) {
    super(`Datos de cliente inválidos: ${motivo}`);
  }
}

/** Antitrampa: se intentó sellar fuera del horario de atención. */
export class FueraDeHorarioError extends ErrorDeDominio {
  constructor() {
    super("Solo se puede sellar en el horario de atención");
  }
}

/** Antitrampa: se alcanzó el máximo de sellos del día. */
export class LimiteDiarioError extends ErrorDeDominio {
  constructor(maximo: number) {
    super(`Ya se alcanzó el máximo de ${maximo} sellos por día`);
  }
}

/** Antitrampa: el último sello fue hace muy poco. */
export class SelloDemasiadoProntoError extends ErrorDeDominio {
  constructor(minutos: number) {
    super(`Debe esperar ${minutos} minutos entre sellos`);
  }
}

/** No existe una tarjeta con ese identificador o token. No repite el dato recibido. */
export class TarjetaNoEncontradaError extends ErrorDeDominio {
  constructor() {
    super("No existe la tarjeta");
  }
}

/** Otro proceso modificó la tarjeta mientras se procesaba: hay que reintentar. */
export class ConflictoDeConcurrenciaError extends ErrorDeDominio {
  constructor() {
    super("La tarjeta fue modificada por otra operación; vuelva a intentarlo");
  }
}

/** No existe un cliente con ese identificador. */
export class ClienteNoEncontradoError extends ErrorDeDominio {
  constructor(clienteId: string) {
    super(`No existe el cliente ${clienteId}`);
  }
}

/** El código escaneado no es válido, venció o ya se usó. */
export class CodigoInvalidoError extends ErrorDeDominio {
  constructor() {
    super("El código no es válido, venció o ya fue usado");
  }
}

/** El cliente no dio su autorización de tratamiento de datos. */
export class AutorizacionRequeridaError extends ErrorDeDominio {
  constructor() {
    super("Se requiere la autorización de tratamiento de datos");
  }
}

/** Se lanza al intentar canjear sin tener un premio disponible. */
export class PremioNoDisponibleError extends ErrorDeDominio {
  constructor() {
    super("La tarjeta no tiene un premio disponible para canjear");
  }
}
