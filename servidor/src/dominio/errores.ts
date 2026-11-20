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

/** Se lanza al intentar canjear sin tener un premio disponible. */
export class PremioNoDisponibleError extends ErrorDeDominio {
  constructor() {
    super("La tarjeta no tiene un premio disponible para canjear");
  }
}
