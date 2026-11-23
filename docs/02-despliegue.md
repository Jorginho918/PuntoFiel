# 02 · Despliegue: Supabase + Render + Cloudflare Pages

> **Versión:** 0.3 · **Fecha:** 2026-11-22 · **Estado:** Desplegado. Supabase (`puntofiel-pruebas`), Render (`https://puntofiel-api.onrender.com`) y Cloudflare Pages (`https://puntofiel-8k1.pages.dev`) funcionando de punta a punta. Pendiente: probar caja y panel con las claves reales y un celular real.
> **Curso:** IS294 Arquitectura Cliente Servidor (Proyecto Final 1)

> **Resumen para el dueño**
> El sistema se publica en tres servicios gratuitos: la base de datos en **Supabase**, la API en **Render** y las webs (tarjeta, caja y panel) en **Cloudflare Pages**. Esta guía dice qué crear en cada uno, qué valores copiar de uno al otro y cómo comprobar que todo funciona. Los secretos (claves) nunca se escriben en el repositorio: se pegan en los paneles de cada servicio.

## 1. Cómo quedan conectados

```
Celular / tablet          Cloudflare Pages            Render                  Supabase
(navegador)         ──►   webs: /  /caja/  /caja/panel/ ─► API (Node + Express) ──► PostgreSQL
                          HTML + TypeScript          hexágono + adaptadores    (solo la API la toca)
```

| Servicio | Qué aloja | Qué necesita saber de los otros | Dónde se configura |
| --- | --- | --- | --- |
| Supabase | Las tablas | Nada | SQL Editor (`servidor/db/schema.sql`) |
| Render | La API | URL y clave secreta de Supabase; dirección de la web | `render.yaml` + variables al crear el servicio |
| Cloudflare Pages | Las 3 webs | Dirección de la API | Variables `VITE_*` del proyecto |

Las webs nunca hablan con la base de datos: todo pasa por la API (regla del hexágono).

## 2. Paso 1 · Supabase (la base de datos) 👤

1. Entra a supabase.com y crea un proyecto en la región **East US (North Virginia)**, la más cercana a Colombia. Recomendado: **dos proyectos**, uno de pruebas (`puntofiel-pruebas`) y otro para la demostración (`puntofiel-demo`). El plan gratis permite **2 proyectos activos por cuenta**: si ya tienes dos, pausa uno (reversible; mientras esté pausado no responde) o reutiliza uno de PuntoFiel. En el formulario deja **desmarcadas** "Grant API access to new tables automatically" y "Enable RLS on new tables automatically": el esquema ya activa RLS y da permiso solo a `service_role`.
2. Abre **SQL Editor**, pega todo el contenido de `servidor/db/schema.sql` y pulsa **Run**. Se puede correr más de una vez.
3. Abre **Project Settings → API** y copia dos valores:
   - **Project URL** (`https://xxxx.supabase.co`).
   - La clave **secreta / `service_role`**. **No** uses la clave pública (`anon` / publishable): esa no puede escribir porque las tablas tienen RLS activado sin políticas.
4. En tu computador, copia `servidor/.env.example` a `servidor/.env` (Git lo ignora) y completa `SUPABASE_URL` y `SUPABASE_SERVICE_KEY`.
5. Comprueba los repositorios contra la base real (usa el proyecto de **pruebas**):

```powershell
cd servidor
npm run test:supabase
```

   Deben pasar las 22 pruebas de contrato (las mismas que ya pasan con los repositorios en memoria). Esas pruebas dejan filas; se limpian con el SQL del final de `schema.sql`.

> **Plan gratis:** Supabase **pausa** los proyectos que pasan una semana sin actividad. Antes de la defensa, entra al panel y pulsa *Restore* si está pausado.

## 3. Paso 2 · Render (la API) 👤

1. Genera tres secretos en tu terminal (uno por cada clave; **no los compartas ni los subas a Git**):

```powershell
node -e "console.log(require('crypto').randomBytes(18).toString('base64url'))"
```

   - `CLAVE_CAJA`: la usa la tablet y el cajero.
   - `CLAVE_DUENO`: la usa solo el dueño. **Debe ser distinta** a la de la caja (la API se niega a arrancar si son iguales).
   - `SECRETO_QR` lo genera Render solo (`generateValue` en `render.yaml`).

2. En render.com: **New → Blueprint** y elige este repositorio. Render lee `render.yaml` y te pide los valores marcados `sync: false`:

| Variable | Qué poner |
| --- | --- |
| `SUPABASE_URL` | El Project URL del paso 1 (proyecto de **demo**) |
| `SUPABASE_SERVICE_KEY` | La clave secreta del paso 1 |
| `CLAVE_CAJA` y `CLAVE_DUENO` | Los secretos que generaste |
| `ORIGENES_PERMITIDOS` | Por ahora un valor provisional (`https://puntofiel.pages.dev`); se corrige en el paso 4 |
| `URL_BASE_WEB` | Igual que el anterior |

3. Cuando termine el despliegue, copia la dirección del servicio (`https://puntofiel-api.onrender.com`) y ábrela con `/salud` al final: debe responder `{"estado":"ok"}`.

> **Plan gratis:** el servicio se duerme tras 15 minutos sin uso y la primera petición tarda de 30 a 60 s. La tablet de la caja pide un QR nuevo cada ~22 s, así que **mientras la caja está abierta el servicio no se duerme**. Solo la primera apertura del día es lenta.

Los límites del negocio (`HORA_APERTURA`, `HORA_CIERRE`, `MINUTOS_ENTRE_SELLOS`, `MAX_SELLOS_POR_DIA`, `RECOMPENSA`) tienen valores por defecto. Si el horario real de Don Café no es de 8 a 20, agrégalos en **Render → Environment**.

## 4. Paso 3 · Cloudflare Pages (las webs) 👤

1. En dash.cloudflare.com: **Workers & Pages → Create → Pages → Connect to Git** y elige este repositorio.
2. Configuración del proyecto:

| Campo | Valor |
| --- | --- |
| Framework preset | None |
| Root directory | `clientes` |
| Build command | `npm run build` |
| Build output directory | `dist` |

3. En **Environment variables** agrega:

| Variable | Valor |
| --- | --- |
| `VITE_API_URL` | La dirección de Render del paso 2 (sin barra final) |
| `VITE_NOMBRE_NEGOCIO` | `Don Café` |
| `NODE_VERSION` | `22` |

   Estas variables `VITE_*` **quedan visibles en el sitio publicado**: nunca pongas una clave aquí.

4. Despliega. Anota la dirección que te dé (`https://xxxx.pages.dev`). Las cabeceras de seguridad (`clientes/public/_headers`) se aplican solas.

> **Lo que pasó en el despliegue real (para que no te sorprenda):**
> - Cloudflare muestra por defecto un flujo nuevo (Workers). Esta guía usa el flujo de **Pages**: abajo hay un enlace "Continúa en Pages".
> - El nombre `puntofiel.pages.dev` **ya estaba tomado** por otra persona; Cloudflare asignó `puntofiel-8k1.pages.dev`. No uses una dirección que no sea tuya como valor provisional de `ORIGENES_PERMITIDOS`: la API le daría permiso a esa web. Se usó `https://pendiente.invalid` hasta tener la real.
> - Al conectar GitHub, Render viene marcado en "All repositories": cámbialo a **Only select repositories** y elige solo `PuntoFiel`.
> - En Render, al editar variables, hay que **escribir** el valor en el campo (no asignarlo por código) y confirmar con "Save, rebuild, and deploy".

## 5. Paso 4 · Cerrar el círculo 👤

Ahora que existen las dos direcciones públicas:

1. En **Render → Environment**, corrige `ORIGENES_PERMITIDOS` y `URL_BASE_WEB` con la dirección exacta de Cloudflare Pages: **con `https://` y sin barra final**. Render se reinicia solo. Si estas dos direcciones no coinciden exactamente, el navegador bloquea las llamadas (error CORS).
2. Cambiar `VITE_API_URL` o `NOMBRE_NEGOCIO` exige un nuevo despliegue en Cloudflare (se vuelven a compilar).

## 6. Paso 5 · Comprobar que todo funciona

Desde `servidor/`, con las direcciones reales (no necesitan ninguna clave):

```powershell
$env:BASE = "https://puntofiel-api.onrender.com"
$env:ORIGEN = "https://xxxx.pages.dev"
npm run humo
```

Hace 10 comprobaciones públicas (salud, rutas protegidas, 404, CORS...). Para el recorrido completo (inscribir, sellar, panel) agrega tus claves **solo en tu terminal**:

```powershell
$env:CLAVE_CAJA = "..."
$env:CLAVE_DUENO = "..."
npm run humo
```

Crea un cliente "Prueba de humo". Se borra con: `delete from clientes where nombre = 'Prueba de humo';` en el SQL Editor.

Después prueba a mano, desde un celular real: abre la web, crea una tarjeta, abre `/caja/` en una tablet, escanea el QR con la cámara y mira el resultado; desde la caja pulsa «Panel del dueño» (o abre `/caja/panel/`) y entra con la clave del dueño.

## 7. Lista para el día de la defensa

- [ ] Supabase **no** está pausado (entrar al panel y comprobar).
- [ ] **2 minutos antes** abre `https://…onrender.com/salud` para despertar la API.
- [ ] Abre `/caja/`, entra con la clave y comprueba que el QR cambia.
- [ ] Tienes un cliente de demostración con 9 sellos para mostrar el premio (o usa `HORA_APERTURA`/`HORA_CIERRE` si la demo es fuera del horario).
- [ ] Borra los datos de prueba si no quieres que aparezcan en el panel.
- [ ] El reloj de la tablet está bien (si no, la caja lo avisa en pantalla).

## 8. Problemas frecuentes

| Síntoma | Causa probable | Qué hacer |
| --- | --- | --- |
| La web dice "No hay conexión" | La API está dormida o `VITE_API_URL` está mal | Abrir `/salud` y esperar; revisar la variable y volver a desplegar |
| Error CORS en la consola | `ORIGENES_PERMITIDOS` no coincide con la dirección de la web | Copiarla exacta: `https://`, sin barra final |
| "La clave no es correcta" en la caja | `CLAVE_CAJA` distinta a la que escribes (o usaste la del dueño) | Revisar Render → Environment |
| "Solo se puede sellar en el horario de atención" | Fuera de `HORA_APERTURA`–`HORA_CIERRE` | Ajustar las variables o probar dentro del horario |
| La API no arranca en Render | Falta una variable obligatoria | Ver *Logs*: el mensaje dice cuál falta |
| El build de Render falla con "tsc: not found" | No se instalaron las dependencias de desarrollo | `render.yaml` ya usa `npm ci --include=dev` |
| El panel/caja no cargan en Pages | `Root directory` mal puesto | Debe ser `clientes` |

## 9. Seguridad: qué va dónde

| Secreto | Dónde vive | Nunca en |
| --- | --- | --- |
| `SUPABASE_SERVICE_KEY`, `CLAVE_CAJA`, `CLAVE_DUENO`, `SECRETO_QR` | Variables de Render | Git, las webs, el chat |
| Clave de la caja / del dueño al usar las webs | `localStorage` del dispositivo (se borra con "Cerrar caja" / "Cerrar panel") | El código, variables `VITE_*` |
| `VITE_API_URL`, `VITE_NOMBRE_NEGOCIO` | Variables de Cloudflare (son públicas) | — |

Si una clave se filtra: cámbiala en Render (la API se reinicia sola) y, si es la de Supabase, genera una nueva en *Project Settings → API*.
