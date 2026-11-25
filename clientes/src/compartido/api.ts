// Cliente de la API: lo único de las webs que sabe cómo se habla con el servidor.
// Las pantallas lo reciben ya armado, así que en las pruebas se le pasa un fetch falso.

export interface DatosInscripcion {
  readonly nombre: string;
  readonly telefono: string;
  readonly autorizaDatos: boolean;
  readonly fechaNacimiento?: string;
}

export interface RespuestaInscripcion {
  readonly clienteId: string;
  readonly tarjetaId: string;
  readonly token: string;
  readonly tarjetaDigital: { readonly tipo: string; readonly enlace: string };
}

export interface RespuestaTarjeta {
  readonly tarjetaId: string;
  readonly clienteId: string;
  readonly nombreCliente: string;
  readonly recompensa: string;
  readonly sellos: number;
  readonly estado: string;
  readonly sellosParaPremio: number;
  readonly historial: readonly { readonly cantidad: number; readonly fecha: string; readonly origen: string }[];
}

export interface RespuestaReserva {
  /** Reemplaza al código de la caja para sellar: sirve una vez y dura más tiempo. */
  readonly comprobante: string;
  /** Fecha ISO hasta la que se puede usar. */
  readonly venceEn: string;
}

export interface RespuestaSello {
  readonly tarjetaId: string;
  readonly cantidadSumada: number;
  readonly sellos: number;
  readonly estado: string;
}

export interface RespuestaCanje {
  readonly tarjetaId: string;
  readonly recompensa: string;
  readonly sellosRestantes: number;
  readonly estado: string;
}

export interface RespuestaCodigo {
  readonly codigo: string;
  /** Fecha ISO en que vence el código. */
  readonly venceEn: string;
}

export interface RespuestaResumen {
  /** Día de "hoy" en hora de Colombia (AAAA-MM-DD). */
  readonly fecha: string;
  readonly clientes: { readonly totales: number; readonly nuevosHoy: number };
  readonly hoy: { readonly sellos: number; readonly visitas: number; readonly canjes: number };
  readonly canjesTotales: number;
  readonly premiosPendientes: number;
  readonly ultimosCanjes: readonly {
    readonly nombreCliente: string;
    readonly recompensa: string;
    /** Fecha ISO. */
    readonly fecha: string;
  }[];
}

export interface CifrasDia {
  readonly sellos: number;
  readonly visitas: number;
  readonly canjes: number;
  readonly clientesNuevos: number;
}

export interface RespuestaEstadisticas {
  /** Los últimos 7 días, del más antiguo al de hoy. */
  readonly dias: readonly (CifrasDia & { readonly fecha: string })[];
  readonly totales: CifrasDia;
}

export interface RespuestaClientes {
  readonly clientes: readonly {
    readonly clienteId: string;
    readonly nombre: string;
    readonly telefono: string;
    readonly sellos: number;
    readonly estado: string;
    /** Fecha ISO del último sello, o null si todavía no ha sellado. */
    readonly ultimaVisita: string | null;
    readonly inscritoEn: string;
  }[];
  readonly hayMas: boolean;
}

/** El servidor respondió con un error (400, 401, 404, 429...). */
export class ErrorDeApi extends Error {
  constructor(
    readonly estado: number,
    readonly tipo: string,
    mensaje: string,
  ) {
    super(mensaje);
    this.name = "ErrorDeApi";
  }
}

/** No se pudo hablar con el servidor (sin internet, servidor dormido, CORS...). */
export class ErrorDeRed extends Error {
  constructor() {
    super("Sin conexión con el servidor");
    this.name = "ErrorDeRed";
  }
}

export interface ClienteApi {
  inscribir(datos: DatosInscripcion): Promise<RespuestaInscripcion>;
  consultar(token: string): Promise<RespuestaTarjeta>;
  sellar(token: string, codigo: string): Promise<RespuestaSello>;
  reservarCodigo(codigo: string): Promise<RespuestaReserva>;
  canjear(token: string, claveCaja: string): Promise<RespuestaCanje>;
  generarCodigo(claveCaja: string): Promise<RespuestaCodigo>;
  resumenPanel(claveCaja: string): Promise<RespuestaResumen>;
  estadisticasPanel(claveCaja: string): Promise<RespuestaEstadisticas>;
  clientesPanel(claveCaja: string, buscar?: string): Promise<RespuestaClientes>;
}

interface Opciones {
  readonly cuerpo?: unknown;
  readonly claveCaja?: string;
}

export function crearClienteApi(baseUrl: string, fetchFn: typeof fetch = (...args) => fetch(...args)): ClienteApi {
  const base = baseUrl.replace(/\/+$/, "");

  async function pedir<T>(metodo: string, ruta: string, { cuerpo, claveCaja }: Opciones = {}): Promise<T> {
    const encabezados: Record<string, string> = {};
    if (cuerpo !== undefined) encabezados["content-type"] = "application/json";
    if (claveCaja !== undefined) encabezados["x-clave-caja"] = claveCaja;

    let respuesta: Response;
    try {
      respuesta = await fetchFn(base + ruta, {
        method: metodo,
        headers: encabezados,
        body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      });
    } catch {
      throw new ErrorDeRed();
    }

    const json = await leerJson(respuesta);
    if (!respuesta.ok) {
      const { tipo, mensaje } = descripcionDelError(json);
      throw new ErrorDeApi(respuesta.status, tipo, mensaje);
    }
    if (json === undefined) throw new ErrorDeApi(respuesta.status, "RespuestaInesperada", "El servidor no respondió JSON");
    return json as T;
  }

  return {
    inscribir: (datos) => pedir("POST", "/clientes", { cuerpo: datos }),
    consultar: (token) => pedir("GET", `/tarjetas/${encodeURIComponent(token)}`),
    sellar: (token, codigo) => pedir("POST", "/sellos", { cuerpo: { token, codigo } }),
    reservarCodigo: (codigo) => pedir("POST", "/codigos/reservar", { cuerpo: { codigo } }),
    canjear: (token, claveCaja) => pedir("POST", "/canjes", { cuerpo: { token }, claveCaja }),
    generarCodigo: (claveCaja) => pedir("GET", "/caja/qr", { claveCaja }),
    resumenPanel: (claveCaja) => pedir("GET", "/panel/resumen", { claveCaja }),
    estadisticasPanel: (claveCaja) => pedir("GET", "/panel/estadisticas", { claveCaja }),
    clientesPanel: (claveCaja, buscar = "") =>
      pedir("GET", buscar === "" ? "/panel/clientes" : `/panel/clientes?buscar=${encodeURIComponent(buscar)}`, { claveCaja }),
  };
}

async function leerJson(respuesta: Response): Promise<unknown> {
  try {
    return JSON.parse(await respuesta.text());
  } catch {
    return undefined;
  }
}

function descripcionDelError(json: unknown): { tipo: string; mensaje: string } {
  const error = (json as { error?: { tipo?: unknown; mensaje?: unknown } } | undefined)?.error;
  return {
    tipo: typeof error?.tipo === "string" ? error.tipo : "RespuestaInesperada",
    mensaje: typeof error?.mensaje === "string" ? error.mensaje : "Respuesta inesperada del servidor",
  };
}
