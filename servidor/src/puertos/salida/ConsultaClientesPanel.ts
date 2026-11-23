/** Una fila de la lista de clientes del dueño. */
export interface FilaClientePanel {
  readonly clienteId: string;
  readonly nombre: string;
  readonly telefono: string;
  readonly sellos: number;
  /** Estado de la tarjeta: "activa", "premio_disponible" o "bloqueada" ("sin_tarjeta" si el cliente aún no tiene una). */
  readonly estado: string;
  /** Fecha del último sello, o null si todavía no ha sellado. */
  readonly ultimaVisita: Date | null;
  readonly inscritoEn: Date;
}

/**
 * Puerto de LECTURA para la lista de clientes del dueño. Devuelve primero a los inscritos más
 * recientemente. `texto` busca (sin importar mayúsculas) dentro del nombre o del teléfono; vacío trae a todos.
 */
export interface ConsultaClientesPanel {
  buscar(texto: string, limite: number): Promise<readonly FilaClientePanel[]>;
}
