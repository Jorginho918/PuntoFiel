import "../compartido/estilos.css";
import { crearClienteApi } from "../compartido/api";
import { API_URL, NOMBRE_NEGOCIO } from "../compartido/config";
import { codigoDeBusqueda } from "../compartido/enlaces";
import { resolverToken } from "../compartido/token";
import { almacenSeguro } from "./almacen";
import type { Contexto } from "./contexto";
import { pantallaSellar } from "./pantallas/sellar";
import { pantallaTarjeta } from "./pantallas/tarjeta";
import { pantallaUnirse } from "./pantallas/unirse";

type Pantalla = (c: Contexto, token: string, codigo: string) => void;

/**
 * Qué pantalla se muestra según haya token (T) y/o código del QR (C) en la dirección.
 * Es una tabla: no hay `if` por caso.
 */
const PANTALLAS: Readonly<Record<string, Pantalla>> = {
  "T-": (c, token) => pantallaTarjeta(c, token),
  TC: (c, token, codigo) => pantallaSellar(c, token, codigo),
  "-C": (c) => pantallaUnirse(c, "Primero crea tu tarjeta: al terminar, tu sello se agrega solo si el QR sigue vigente."),
  "--": (c) => pantallaUnirse(c),
};

const raiz = document.getElementById("app");
if (raiz === null) throw new Error("Falta el elemento #app en la página");

const contexto: Contexto = {
  api: crearClienteApi(API_URL),
  raiz,
  almacen: almacenSeguro(),
  arrancar,
};

function arrancar(): void {
  const token = resolverToken(location.hash, contexto.almacen);
  const codigo = codigoDeBusqueda(location.search);
  const clave = `${token === null ? "-" : "T"}${codigo === null ? "-" : "C"}`;
  (PANTALLAS[clave] as Pantalla)(contexto, token ?? "", codigo ?? "");
}

document.title = NOMBRE_NEGOCIO;
arrancar();

// El service worker solo se registra en la versión publicada: en desarrollo cachearía cosas viejas.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  void navigator.serviceWorker.register("/sw.js").catch(() => {
    // Sin service worker la web funciona igual; solo no se podrá abrir sin internet.
  });
}
