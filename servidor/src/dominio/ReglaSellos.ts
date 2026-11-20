import type { ContextoSello } from "./ContextoSello";

/** Strategy: define cuántos sellos suma una visita según la promoción vigente. */
export abstract class ReglaSellos {
  abstract cantidad(): number;
  abstract aplicaA(contexto: ContextoSello): boolean;
}
