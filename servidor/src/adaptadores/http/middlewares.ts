import { createHash, timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";
import { NoAutorizadoError } from "./errores";

function huella(texto: string): Buffer {
  return createHash("sha256").update(texto).digest();
}

/** Exige una clave en un encabezado. Se compara en tiempo constante. */
export function exigirClave(encabezado: string, esperada: string): RequestHandler {
  const huellaEsperada = huella(esperada);
  return (req, _res, next) => {
    const dada = huella(req.get(encabezado) ?? "");
    next(timingSafeEqual(dada, huellaEsperada) ? undefined : new NoAutorizadoError());
  };
}

/** Deja pasar solo a las webs conocidas (Cloudflare Pages) y responde el preflight. */
export function cors(origenesPermitidos: readonly string[]): RequestHandler {
  return (req, res, next) => {
    const origen = req.get("origin");
    if (origen !== undefined && origenesPermitidos.includes(origen)) {
      res.setHeader("Access-Control-Allow-Origin", origen);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Clave-Caja, X-Clave-Dueno");
      // El navegador recuerda el permiso 2 horas (el máximo de Chrome) y no repite el preflight en cada sello.
      res.setHeader("Access-Control-Max-Age", "7200");
    }
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  };
}
