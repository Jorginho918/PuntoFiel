// Raíz de composición: el ÚNICO lugar donde se crean los adaptadores y se inyectan
// en los casos de uso. Ninguna otra clase sabe qué adaptador está usando.
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createClient } from "@supabase/supabase-js";
import type { Express } from "express";
import { crearApp } from "./adaptadores/http/crearApp";
import { GeneradorUuid } from "./adaptadores/identificadores/GeneradorUuid";
import { QRDinamicoFirmado } from "./adaptadores/lectores/QRDinamicoFirmado";
import { PublicadorEnMemoria } from "./adaptadores/notificaciones/PublicadorEnMemoria";
import { RegistroConsola } from "./adaptadores/notificaciones/RegistroConsola";
import { MemoriaConsultaClientesPanel } from "./adaptadores/persistencia/MemoriaConsultaClientesPanel";
import { MemoriaConsultaEstadisticas } from "./adaptadores/persistencia/MemoriaConsultaEstadisticas";
import { MemoriaConsultaResumen } from "./adaptadores/persistencia/MemoriaConsultaResumen";
import { MemoriaRepositorioCanjes } from "./adaptadores/persistencia/MemoriaRepositorioCanjes";
import { MemoriaRepositorioClientes } from "./adaptadores/persistencia/MemoriaRepositorioClientes";
import { MemoriaRepositorioCodigosUsados } from "./adaptadores/persistencia/MemoriaRepositorioCodigosUsados";
import { MemoriaRepositorioMovimientos } from "./adaptadores/persistencia/MemoriaRepositorioMovimientos";
import { MemoriaRepositorioTarjetas } from "./adaptadores/persistencia/MemoriaRepositorioTarjetas";
import { MemoriaRepositorioTarjetasDigitales } from "./adaptadores/persistencia/MemoriaRepositorioTarjetasDigitales";
import type { Persistencia } from "./adaptadores/persistencia/Persistencia";
import { crearRepositoriosSupabase } from "./adaptadores/persistencia/supabase/crearRepositoriosSupabase";
import { RelojSistema } from "./adaptadores/reloj/RelojSistema";
import { FabricaPWA } from "./adaptadores/tarjetas/FabricaPWA";
import { ActualizadorTarjetaDigital } from "./aplicacion/ActualizadorTarjetaDigital";
import { CanjearPremio } from "./aplicacion/CanjearPremio";
import { ConsultarEstadisticasPanel } from "./aplicacion/ConsultarEstadisticasPanel";
import { ReservarCodigo } from "./aplicacion/ReservarCodigo";
import { ListarClientesPanel } from "./aplicacion/ListarClientesPanel";
import { ConsultarResumenPanel } from "./aplicacion/ConsultarResumenPanel";
import { ConsultarTarjeta } from "./aplicacion/ConsultarTarjeta";
import { GenerarCodigoCaja } from "./aplicacion/GenerarCodigoCaja";
import { InscribirCliente } from "./aplicacion/InscribirCliente";
import { SellarTarjeta } from "./aplicacion/SellarTarjeta";
import { SelectorDeFabrica } from "./aplicacion/SelectorDeFabrica";
import { DobleSello } from "./dominio/DobleSello";
import { PoliticaAntitrampa } from "./dominio/PoliticaAntitrampa";
import { PremioCanjeado, SelloAgregado, TarjetaBloqueada } from "./dominio/eventos";
import { ProductoGratis } from "./dominio/ProductoGratis";
import { SelectorDeRegla } from "./dominio/SelectorDeRegla";
import { SelloCumpleanos } from "./dominio/SelloCumpleanos";
import { SelloNormal } from "./dominio/SelloNormal";
import type { Reloj } from "./puertos/salida/Reloj";

export type Entorno = Record<string, string | undefined>;

// --- Lectura del entorno: todo lo que cambia entre máquinas viene de variables ---

function requerida(env: Entorno, nombre: string): string {
  const valor = env[nombre];
  if (valor === undefined || valor.trim() === "") throw new Error(`Falta la variable de entorno ${nombre}`);
  return valor;
}

function entero(env: Entorno, nombre: string, porDefecto: number): number {
  const valor = env[nombre];
  if (valor === undefined || valor.trim() === "") return porDefecto;
  const numero = Number(valor);
  if (!Number.isInteger(numero)) throw new Error(`La variable ${nombre} debe ser un número entero`);
  return numero;
}

function lista(env: Entorno, nombre: string): string[] {
  return (env[nombre] ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter((x) => x !== "");
}

// --- Persistencia: se elige por nombre, sin `if` ---

type CrearPersistencia = (env: Entorno, reloj: Reloj) => Persistencia;

const PERSISTENCIAS: Record<string, CrearPersistencia> = {
  memoria: (_env, reloj) => {
    const tarjetas = new MemoriaRepositorioTarjetas();
    const clientes = new MemoriaRepositorioClientes();
    const movimientos = new MemoriaRepositorioMovimientos();
    const canjes = new MemoriaRepositorioCanjes();
    return {
      tarjetas,
      clientes,
      movimientos,
      canjes,
      digitales: new MemoriaRepositorioTarjetasDigitales(),
      usados: new MemoriaRepositorioCodigosUsados(reloj),
      resumen: new MemoriaConsultaResumen({ clientes, tarjetas, movimientos, canjes }),
      estadisticas: new MemoriaConsultaEstadisticas({ clientes, movimientos, canjes }),
      clientesPanel: new MemoriaConsultaClientesPanel({ clientes, tarjetas, movimientos }),
    };
  },
  supabase: (env) =>
    crearRepositoriosSupabase(
      createClient(requerida(env, "SUPABASE_URL"), requerida(env, "SUPABASE_SERVICE_KEY"), {
        auth: { persistSession: false },
      }),
    ),
};

export interface Sistema {
  readonly app: Express;
}

/** Arma todo el sistema. El reloj se puede reemplazar en las pruebas. */
export function componerSistema(env: Entorno, reloj: Reloj = new RelojSistema()): Sistema {
  const modo = env.PERSISTENCIA ?? "memoria";
  const crearPersistencia = PERSISTENCIAS[modo];
  if (crearPersistencia === undefined) {
    throw new Error(`PERSISTENCIA debe ser una de: ${Object.keys(PERSISTENCIAS).join(", ")} (recibió "${modo}")`);
  }
  const persistencia = crearPersistencia(env, reloj);

  const generador = new GeneradorUuid();
  const registro = new RegistroConsola();
  const qr = new QRDinamicoFirmado({
    secreto: requerida(env, "SECRETO_QR"),
    reloj,
    usados: persistencia.usados,
    generador,
    vigenciaReservaSegundos: entero(env, "MINUTOS_RESERVA_CODIGO", 20) * 60,
  });

  // Las tarjetas Google Wallet (día 7) se agregan aquí con su fábrica; hoy todos reciben la PWA.
  const fabricas = new SelectorDeFabrica([], new FabricaPWA(env.URL_BASE_WEB ?? "http://localhost:5173"));

  // Observer: quién reacciona a cada evento se decide aquí, no en los casos de uso.
  const publicador = new PublicadorEnMemoria(registro);
  const actualizador = new ActualizadorTarjetaDigital({
    tarjetas: persistencia.tarjetas,
    digitales: persistencia.digitales,
    fabricas,
  });
  publicador.suscribir(SelloAgregado, actualizador);
  publicador.suscribir(PremioCanjeado, actualizador);
  publicador.suscribir(TarjetaBloqueada, actualizador);

  // El mismo premio se muestra al consultar y se entrega al canjear.
  const recompensa = new ProductoGratis(env.RECOMPENSA ?? "Un vaso de 8 Oz");

  const app = crearApp(
    {
      inscribir: new InscribirCliente({
        clientes: persistencia.clientes,
        tarjetas: persistencia.tarjetas,
        digitales: persistencia.digitales,
        fabricas,
        reloj,
        generador,
      }),
      consultar: new ConsultarTarjeta({
        tarjetas: persistencia.tarjetas,
        movimientos: persistencia.movimientos,
        clientes: persistencia.clientes,
        recompensa,
      }),
      generarCodigo: new GenerarCodigoCaja({ generador: qr }),
      reservarCodigo: new ReservarCodigo({ reservador: qr }),
      sellar: new SellarTarjeta({
        lector: qr,
        tarjetas: persistencia.tarjetas,
        clientes: persistencia.clientes,
        movimientos: persistencia.movimientos,
        selector: new SelectorDeRegla(new SelloNormal(), [
          new DobleSello(entero(env, "DIA_DOBLE_SELLO", 2)),
          new SelloCumpleanos(),
        ]),
        politica: new PoliticaAntitrampa({
          minutosEntreSellos: entero(env, "MINUTOS_ENTRE_SELLOS", 10),
          maxSellosPorDia: entero(env, "MAX_SELLOS_POR_DIA", 3),
          horaApertura: entero(env, "HORA_APERTURA", 8),
          horaCierre: entero(env, "HORA_CIERRE", 20),
        }),
        reloj,
        publicador,
        generador,
        registro,
      }),
      canjear: new CanjearPremio({
        tarjetas: persistencia.tarjetas,
        canjes: persistencia.canjes,
        recompensa,
        reloj,
        publicador,
        generador,
      }),
      resumenPanel: new ConsultarResumenPanel({ resumen: persistencia.resumen, reloj }),
      estadisticasPanel: new ConsultarEstadisticasPanel({ estadisticas: persistencia.estadisticas, reloj }),
      clientesPanel: new ListarClientesPanel({ clientes: persistencia.clientesPanel }),
    },
    {
      claveCaja: requerida(env, "CLAVE_CAJA"),
      origenesPermitidos: lista(env, "ORIGENES_PERMITIDOS"),
      registro,
    },
  );

  return { app };
}

function iniciar(): void {
  try {
    const { app } = componerSistema(process.env);
    const puerto = entero(process.env, "PORT", 3000);
    app.listen(puerto, () => console.log(`PuntoFiel escuchando en el puerto ${puerto}`));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

// Solo arranca el servidor si este archivo se ejecuta directamente (no al importarlo en las pruebas).
const argumento = process.argv[1];
if (argumento !== undefined && import.meta.url === pathToFileURL(resolve(argumento)).href) {
  iniciar();
}
