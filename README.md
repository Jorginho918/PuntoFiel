# PuntoFiel

Sistema de tarjetas de fidelización por sellos. Proyecto Final 1 de IS294 Arquitectura Cliente Servidor.

- **Estilo arquitectónico:** hexagonal (puertos y adaptadores).
- **Patrones GoF:** State, Strategy, Observer, Factory Method, Adapter.
- **Stack:** Node + Express + TypeScript, Supabase, Render, Cloudflare Pages.

## Demo desplegada

| Parte | Dirección |
| --- | --- |
| Tarjeta del cliente | https://puntofiel-8k1.pages.dev/ |
| Caja (tablet) | https://puntofiel-8k1.pages.dev/caja/ |
| Estadísticas del negocio | En el menú de la caja (arriba a la derecha): Hoy, Estadísticas y Clientes. Se entra con la misma clave de la caja |
| API (Render, plan gratis) | https://puntofiel-api.onrender.com (`/salud` para despertarla) |

La API se duerme tras 15 minutos sin uso: la primera petición puede tardar de 30 a 60 s.

## Documentación

- [Definición del proyecto](docs/00-definicion.md)
- [Antes y después (SOLID y patrones)](docs/01-antes-despues.md)
- [Despliegue: Supabase + Render + Cloudflare Pages](docs/02-despliegue.md)
- [Bitácora de uso de IA](docs/03-bitacora-ia.md)
- Diagramas (fuente Mermaid en `docs/diagramas/fuente/`, más SVG y PNG):
  - Arquitectura hexagonal: [PNG](docs/diagramas/01-hexagonal.png) · [SVG](docs/diagramas/01-hexagonal.svg)
  - Clases del dominio (State y Strategy): [PNG](docs/diagramas/02-clases-dominio.png) · [SVG](docs/diagramas/02-clases-dominio.svg)
  - Clases de la aplicación, puertos y adaptadores (Observer, Factory Method y Adapter): [PNG](docs/diagramas/03-clases-aplicacion.png) · [SVG](docs/diagramas/03-clases-aplicacion.svg)
  - Código QR de la caja y reserva del sello: [PNG](docs/diagramas/04-clases-qr.png) · [SVG](docs/diagramas/04-clases-qr.svg)
  - Diagrama de clases completo (todo el sistema en una sola imagen, hecho en draw.io): [PNG](docs/diagramas/05-clases-completo.png)

## Cómo correrlo

Requiere Node 22 o superior. Desde `servidor/`:

```powershell
npm install
npm test            # 296 pruebas, todo en memoria
npm run humo        # prueba de humo contra una API ya levantada (local o en Render)
npm run build       # compila y empaqueta a dist/main.js
```

Para arrancar la API local copia `servidor/.env.example` a `servidor/.env`, completa `SECRETO_QR` y `CLAVE_CAJA` y ejecuta:

```powershell
npm run dev
```

Con `PERSISTENCIA=memoria` (por defecto) no necesita base de datos; los datos se pierden al reiniciar. Para usar Supabase: crea un proyecto, pega `servidor/db/schema.sql` en su editor SQL, pon `PERSISTENCIA=supabase`, `SUPABASE_URL` y `SUPABASE_SERVICE_KEY` en el `.env`, y verifica los repositorios con `npm run test:supabase`.

### Las webs (cliente y caja)

Desde `clientes/` (otro paquete, con su propio `npm install`):

```powershell
npm install
npm test            # lógica de las webs (cliente de la API, mensajes, token, renovación del QR)
npm run dev         # http://localhost:5173  (tarjeta del cliente), /caja/ (la tablet, con el menú de estadísticas)
npm run build       # genera dist/ para Cloudflare Pages
```

Copia `clientes/.env.example` a `clientes/.env` si la API no está en `http://localhost:3000`. En el `.env` del servidor, `ORIGENES_PERMITIDOS` debe incluir la dirección de la web (por defecto `http://localhost:5173`). La clave de la caja se escribe en la pantalla de entrada; nunca va en el código ni en variables `VITE_`.

## API

| Método y ruta | Quién | Clave |
| --- | --- | --- |
| `POST /clientes` | Cliente nuevo | — |
| `GET /tarjetas/:token` | Cliente y cajero | token en la ruta |
| `GET /caja/qr` | Tablet de la caja | `X-Clave-Caja` |
| `POST /codigos/reservar` `{codigo}` | Cliente nuevo que escaneó el QR de la caja antes de crear su tarjeta | el código mismo |
| `POST /sellos` `{token, codigo}` | Cliente tras escanear (el código puede ser el de la caja o un comprobante de reserva) | token en el cuerpo |
| `POST /canjes` `{token}` | Cajero | `X-Clave-Caja` |
| `GET /panel/resumen` | Caja (menú «Hoy») | `X-Clave-Caja` |
| `GET /panel/estadisticas` | Caja (menú «Estadísticas», últimos 7 días) | `X-Clave-Caja` |
| `GET /panel/clientes?buscar=` | Caja (menú «Clientes», lista y buscador) | `X-Clave-Caja` |
| `GET /salud` | Render | — |

## Estructura

```
servidor/   API (hexágono: dominio, aplicacion, puertos, adaptadores)
clientes/   tarjeta del cliente (PWA), web de la caja (con las estadísticas del negocio)
antes/      versión "mala" a propósito para el antes/después
docs/       definición, bitácora de IA y diagramas
```
