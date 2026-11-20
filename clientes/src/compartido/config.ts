/** Dirección de la API. En producción viene de VITE_API_URL al compilar. */
export const API_URL: string = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export const NOMBRE_NEGOCIO: string = import.meta.env.VITE_NOMBRE_NEGOCIO ?? "Don Café";
