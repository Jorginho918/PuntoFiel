# PuntoFiel

Sistema de tarjetas de fidelización por sellos. Proyecto Final 1 de IS294 Arquitectura Cliente Servidor.

- **Estilo arquitectónico:** hexagonal (puertos y adaptadores).
- **Patrones GoF:** State, Strategy, Observer, Factory Method, Adapter.
- **Stack:** Node + Express + TypeScript, Supabase, Render, Cloudflare Pages.

## Documentación

- [Definición del proyecto](docs/00-definicion.md)
- [Antes y después (SOLID y patrones)](docs/01-antes-despues.md)
- [Bitácora de uso de IA](docs/BITACORA_IA.md)
- [Diagrama hexagonal (Mermaid)](docs/diagramas/fuente/01-hexagonal.mmd)

## Estructura

```
servidor/   API (hexágono: dominio, aplicacion, puertos, adaptadores)
clientes/   tarjeta del cliente (PWA), web del cajero, panel del dueño
antes/      versión "mala" a propósito para el antes/después
docs/       definición, bitácora de IA y diagramas
```
