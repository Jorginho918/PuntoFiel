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

## Cómo correrlo

Requiere Node 22 o superior. Desde `servidor/`:

```powershell
npm install
npm test            # 241+ pruebas, todo en memoria
npm run build       # compila y empaqueta a dist/main.js
```

Para arrancar la API local copia `servidor/.env.example` a `servidor/.env`, completa `SECRETO_QR` y `CLAVE_CAJA` y ejecuta:

```powershell
npm run dev
```

Con `PERSISTENCIA=memoria` (por defecto) no necesita base de datos; los datos se pierden al reiniciar. Para usar Supabase: crea un proyecto, pega `servidor/db/schema.sql` en su editor SQL, pon `PERSISTENCIA=supabase`, `SUPABASE_URL` y `SUPABASE_SERVICE_KEY` en el `.env`, y verifica los repositorios con `npm run test:supabase`.

## API

| Método y ruta | Quién | Clave |
| --- | --- | --- |
| `POST /clientes` | Cliente nuevo | — |
| `GET /tarjetas/:token` | Cliente | token en la ruta |
| `GET /caja/qr` | Tablet de la caja | `X-Clave-Caja` |
| `POST /sellos` `{token, codigo}` | Cliente tras escanear | token en el cuerpo |
| `POST /canjes` `{token}` | Cajero | `X-Clave-Caja` |
| `GET /salud` | Render | — |

## Estructura

```
servidor/   API (hexágono: dominio, aplicacion, puertos, adaptadores)
clientes/   tarjeta del cliente (PWA), web del cajero, panel del dueño
antes/      versión "mala" a propósito para el antes/después
docs/       definición, bitácora de IA y diagramas
```
