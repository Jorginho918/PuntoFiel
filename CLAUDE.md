# PuntoFiel — Proyecto Final 1, IS294 Arquitectura Cliente Servidor

Sistema de fidelización por sellos para un solo negocio ("Angelo", heladería de helado de yogurt). Proyecto final de la materia Arquitectura Cliente Servidor. TypeScript.
Definición completa: `docs/00-definicion.md` · Bitácora de IA: `docs/BITACORA_IA.md`

Este proyecto es independiente de `Proyectos\Tarjetas de fidelización` (el producto real). No mezclar archivos.

## Arquitectura (obligatorio, se califica: 30 pts)

- Estilo principal: **HEXAGONAL (puertos y adaptadores)**. N capas es solo la vista de despliegue.
- `servidor/src/dominio/` NO importa nada de `aplicacion/`, `puertos/`, `adaptadores/` ni librerías externas (Express, Supabase, Google).
- `servidor/src/aplicacion/` solo conoce el dominio y los puertos.
- `servidor/src/adaptadores/` implementan los puertos; nadie del centro los conoce por nombre.
- Los controladores Express no tienen reglas de negocio: reciben, llaman un caso de uso y responden.
- La composición (crear adaptadores e inyectarlos) solo en `servidor/src/main.ts`.

## SOLID y patrones (25 + 20 pts)

- Cero `if/switch` por tipo, estado, promoción o dispositivo: usar polimorfismo y clases abstractas.
- Patrones: State (`EstadoTarjeta`), Strategy (`ReglaSellos`), Observer (`PublicadorEventos`),
  Factory Method (`FabricaTarjetaDigital`), Adapter (`GoogleWalletAdapter`).
- Subclases nunca lanzan "no implementado" (rompe Liskov).
- `antes/SistemaPuntos.ts` es la versión "mala" a propósito (para el antes/después). No refactorizarla.

## Forma de trabajo

- Responder en español, simple y directo.
- Antes de escribir código: explicar el plan en pasos cortos y esperar mi aprobación.
- Cambios pequeños, con pruebas (Vitest) y un commit por paso.
- Después de cada tarea, proponer una entrada para `docs/BITACORA_IA.md`
  (prompt, qué propuso la IA, problema detectado, corrección manual, justificación).
  La rúbrica exige demostrar que yo audito y corrijo lo que propone la IA.
- Nunca guardar claves en el repositorio: usar `.env` (ignorado por Git).
- Pedir aprobación antes de instalar dependencias nuevas.

## Documentación

- Los documentos de `docs/` llevan encabezado con versión, fecha y estado, y un "Resumen para el dueño".
- La numeración existente no se cambia; los documentos nuevos se agregan al final.
- Diagramas: fuente Mermaid en `docs/diagramas/fuente/` + SVG + PNG. Deben reflejar el código real.

## Stack

Node + Express + TypeScript · Supabase (Postgres) · Render (API) · Cloudflare Pages (webs) · Vitest · GitHub
