/** Todas las fechas se muestran en hora de Colombia, sin importar dónde esté el navegador. */
const ZONA = "America/Bogota";

const fechaYHora = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: ZONA });
const hora = new Intl.DateTimeFormat("es-CO", { hour: "2-digit", minute: "2-digit", timeZone: ZONA });
const diaCorto = new Intl.DateTimeFormat("es-CO", { weekday: "short", day: "numeric", timeZone: ZONA });
const dia = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long", timeZone: ZONA });

export function formatearFechaHora(fecha: string | Date): string {
  return fechaYHora.format(new Date(fecha));
}

export function formatearHora(fecha: Date): string {
  return hora.format(fecha);
}

/** De "2026-11-25" a "mié 25". */
export function formatearDiaCorto(fechaIso: string): string {
  return diaCorto.format(new Date(`${fechaIso}T12:00:00-05:00`));
}

/** De "2026-11-25" a "miércoles, 25 de noviembre". Se usa el mediodía para no caer en otro día por la zona. */
export function formatearDia(fechaIso: string): string {
  return dia.format(new Date(`${fechaIso}T12:00:00-05:00`));
}
