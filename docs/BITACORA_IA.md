# Bitácora de uso de IA

> **Versión:** 0.2 · **Fecha:** 2026-11-19 · **Estado:** En curso

> **Resumen para el dueño**
> Registro de cada vez que usé IA (Claude, Claude Code) en el proyecto: qué le pedí, qué propuso, qué problema encontré y cómo lo corregí yo. La rúbrica la califica con 20 puntos y exige demostrar auditoría y refactorización manual.

## Formato de cada entrada

| Campo | Qué va |
| --- | --- |
| Fecha y herramienta | Ej.: 2026-11-18, Claude (chat) |
| Prompt | El texto exacto (o resumido si es muy largo) |
| Qué propuso la IA | Código o diseño sugerido |
| Problema detectado | Violación de arquitectura, de SOLID o mala práctica |
| Corrección manual | Qué cambié y en qué archivo |
| Justificación | Por qué la corrección respeta el estilo hexagonal |

## Entradas

### 001 · 2026-11-18 · Claude (chat) · Lógica de negocio en la base de datos

- **Prompt:** "Mira mi proyecto de tarjetas de fidelización y dime si sirve para el proyecto de arquitectura."
- **Qué había / qué propuso:** la documentación del producto ponía sellar y canjear como funciones SQL en Postgres (`stamp_card`, `redeem_card`).
- **Problema:** la regla de negocio queda amarrada a la base de datos. Viola la arquitectura hexagonal (el dominio dependería de Postgres) y la inversión de dependencias.
- **Corrección:** la lógica se mueve a los casos de uso `SellarTarjeta` y `CanjearPremio` y a la entidad `Tarjeta`; la base de datos solo guarda, a través del puerto `RepositorioTarjetas`.
- **Justificación:** el centro del hexágono no debe conocer la tecnología de persistencia.

### 002 · 2026-11-18 · Claude (chat) · Faltaban patrones GoF

- **Prompt:** "Mira la rúbrica de todo y dime si nos toca colocar algo más."
- **Qué propuso antes:** un diseño con SOLID y capas, pero sin patrones de diseño GoF identificados.
- **Problema:** la rúbrica exige mínimo 3 patrones GoF justificados por el problema que resuelven (20 pts).
- **Corrección:** se agregan State (estados de la tarjeta), Strategy (reglas de sellos), Observer (reacciones a eventos), Factory Method (tarjeta digital por dispositivo) y Adapter (Google Wallet).
- **Justificación:** cada patrón reemplaza un bloque de `if/switch` concreto del diseño.

### 003 · 2026-11-18 · Claude (chat) · Servidor de despliegue

- **Prompt:** "El profesor dijo: N capas, arquitectura hexagonal, ver en qué servidor se monta."
- **Qué había:** la documentación del producto proponía Cloudflare Workers para la API.
- **Problema:** Workers no ejecuta Node.js completo; complica Express y varias librerías para el alcance de la clase.
- **Corrección:** API en Render (Node + Express); Workers queda como opción del producto real.
- **Justificación:** como la arquitectura es hexagonal, cambiar de plataforma después solo afecta a los adaptadores.

### 004 · 2026-11-19 · Claude Code · Plan del día 1 y patrón State de `Tarjeta`

- **Prompt:** rol de arquitecto hexagonal + "lee `00-definicion.md` y `CLAUDE.md`, propón el plan del día 1 sin escribir código y hazme 3 a 5 preguntas antes de empezar".
- **Qué propuso la IA:** un plan de 7 pasos (Git, esqueleto, carpetas, test de límites, estados, `Tarjeta`, bitácora) y 5 preguntas. En la pregunta 2 dejó abierto si el estado recibe la cantidad ya calculada o una `ReglaSellos`, sin decir quién crea la regla. Tampoco definió qué pasa con los sellos sobrantes al canjear ni cómo se bloquea una tarjeta.
- **Problema detectado:** esos huecos dejaban decidir cosas de negocio por defecto dentro del dominio. Si el estado o la `Tarjeta` crean la regla, el dominio elige la promoción y se rompe la inversión de dependencias (D de SOLID). Sin `bloquear()` y `desbloquear()` no se podía probar `EstadoBloqueada`.
- **Corrección manual:** respondí con condiciones. La regla se recibe como parámetro (`tarjeta.sellar(regla)`) y la elegirá el caso de uso `SellarTarjeta`. Los sellos sobrantes se conservan: con 10 o más pasa a `PremioDisponible`, y al canjear se descuentan 10 y vuelve a `Activa` solo si quedan menos de 10. `canjear()` en una tarjeta bloqueada lanza el mismo `TarjetaBloqueadaError`. Agregué `bloquear()` y `desbloquear()` al dominio y dejé para la capa de aplicación quién puede llamarlos.
- **Revisión del código generado:** (a) `Tarjeta.aplicar` repetía la forma de `TransicionTarjeta`; la reemplacé por el tipo existente. (b) Probé el revisor de límites metiendo a propósito un `Malo.ts` con `import express` en `dominio/`: el test falló, y volvió a pasar al borrarlo. (c) Verifiqué con `grep` que no hay `if` ni `switch` en `Tarjeta` ni en los estados; solo quedan dos ternarios numéricos (`>= 10`), que se pueden defender porque no deciden por tipo de estado.
- **Justificación:** los estados no conocen a `Tarjeta`: devuelven la transición (sellos y estado nuevo) y `Tarjeta` la aplica. Así el dominio queda sin dependencias externas, cada estado cumple Liskov (ninguno lanza "no implementado", solo errores de dominio) y todo se prueba sin base de datos.

### 005 · 2026-11-19 · Claude Code · Día 2: Strategy completo, casos de uso y adaptadores en memoria

- **Prompt:** "Sí a las 5 propuestas, adelante con el plan" (el plan del día 2 y mis 5 respuestas: agregar `fechaNacimiento`, antitrampa hoy, puerto `LectorCodigo` con lector falso, una sola recompensa inyectada, puerto de eventos con espía).
- **Qué propuso la IA:** 8 pasos con pruebas primero y un commit por paso: reglas y `SelectorDeRegla`, `Recompensa`, `Cliente`, antitrampa, puertos y eventos, adaptadores en memoria, y los 4 casos de uso. Resultado: 109 pruebas en verde.
- **Problemas detectados al auditar el código de la IA (hechos verificables):**
  1. **Valores inventados por la IA**, que no estaban en la definición: cumpleaños = 3 sellos, horario 8:00 a 20:00 y zona fija UTC-5. Están marcados como provisionales y son parámetros de constructor, no constantes escondidas.
  2. **Puertos que la definición no tenía:** `RepositorioMovimientos`, `RepositorioCanjes` y `GeneradorIdentificadores` (el dominio no puede inventar ids). Se actualizó la tabla de `docs/00-definicion.md` (v0.3).
  3. **Aliasing en los repositorios en memoria:** si devolvieran el mismo objeto, un caso de uso que olvidara `guardar()` pasaría las pruebas igual. Los repositorios guardan y devuelven copias y hay una prueba que lo exige.
  4. **Acoplamiento implícito en `SellarTarjeta`:** `PremioDisponible` se publica comparando `tarjeta.estado !== estadoAntes`, y solo es correcto porque sellar solo puede pasar de Activa a PremioDisponible. Alternativa más explícita: que el estado devuelva los eventos que genera.
  5. **Posible fallo a resolver el día 4:** `LectorCodigo.verificar` se llama primero, así que un QR de uso único se gasta aunque el sello se rechace después (bloqueada o antitrampa). Se dejó primero para no revelar a quien no tiene código si una tarjeta existe o está bloqueada.
- **Revisión con herramientas:** `grep` sobre `dominio/` y `aplicacion/`: los únicos `if` son comprobaciones de `null`, validaciones y umbrales numéricos; ninguno decide por tipo, estado, promoción ni dispositivo. El test de arquitectura ahora también vigila `adaptadores/` (pueden usar librerías, pero nunca importar `aplicacion/`).
- **Corrección manual (a completar por Jorge):** _pendiente: anotar aquí qué cambié yo tras revisar las 5 decisiones anteriores (por ejemplo, si cambio el cumpleaños de 3 sellos, el horario real de Don Café, o decido mover `verificar` después de las validaciones)._
- **Justificación:** el caso de uso solo orquesta puertos; las reglas viven en el dominio (`PoliticaAntitrampa`, `SelectorDeRegla`, estados). Por eso se prueba todo con repositorios en memoria, sin Supabase, y una promoción nueva es una clase nueva (OCP).

### 006 · 2026-11-19 · Claude Code · Día 3: Observer, Factory Method, Adapter y antes/después

- **Prompt:** "Sí a las 5 propuestas, adelante con el plan" (el plan del día 3 y mis 5 respuestas: un observador que falla no tumba el sello y se registra; panel y Wallet como observadores; `dispositivo` como User-Agent con Apple como ejemplo sin registrar; Adapter de Google sobre un cliente falso; `antes/` sin pruebas).
- **Qué propuso la IA:** 8 pasos con pruebas primero y un commit por paso: `PublicadorEnMemoria`, `ActualizadorPanel`, fábricas de tarjeta digital con `SelectorDeFabrica`, `GoogleWalletAdapter`, integración con `InscribirCliente`, prueba de flujo completo, `antes/SistemaPuntos.ts` con su tabla y la bitácora. Resultado: 153 pruebas en verde.
- **Problemas detectados al auditar el código de la IA (hechos verificables):**
  1. **Descuido de la IA en los tests:** un archivo `.test.ts` importaba constantes de otro `.test.ts`, lo que hace que Vitest corra esas pruebas dos veces. Se movieron a `test/adaptadores/dispositivos.ts` antes de implementar.
  2. **Hueco de diseño de la IA:** el plan decía "`ActualizadorWallet` actualiza Google", pero nada registraba qué clientes tienen Wallet; habría llamado a Google para tarjetas PWA. Se agregó el puerto `RepositorioTarjetasDigitales` y el observador se generalizó a `ActualizadorTarjetaDigital`.
  3. **Restricción hexagonal que obligó a mover una clase:** ese observador usa `SelectorDeFabrica` (de `aplicacion/`), y un adaptador no puede importar `aplicacion/`; por eso vive en `aplicacion/` y no en `adaptadores/notificaciones/` como decía la definición.
  4. **`switch` disfrazado evitado:** para pasar el estado de la tarjeta a Google se pensó en una tabla "estado → estado de Google"; se descartó y se muestra el nombre del estado como texto.
  5. **Error de la propia IA corregido:** al escribir `docs/01-antes-despues.md` afirmó "13 condiciones" en `antes/`; al verificar con `grep` el contador incluía un comentario. Son **12** y se corrigió.
  6. **Decisión a revisar:** si la emisión de la tarjeta digital falla durante la inscripción (Google caído), el error sube pero el cliente y su tarjeta ya quedaron guardados.
- **Revisión con herramientas:** `grep` sobre `servidor/src`: cero `if`/`switch` por estado, tipo, promoción, dispositivo o recompensa (solo `null`, validaciones y umbrales). `antes/SistemaPuntos.ts` compila en modo estricto. El test de arquitectura sigue en verde.
- **Corrección manual (a completar por Jorge):** _pendiente: anotar aquí qué cambié yo tras revisar los puntos 2, 3 y 6, y si acepto mover `ActualizadorTarjetaDigital` a `aplicacion/` o prefiero otra solución._
- **Justificación:** `SellarTarjeta` y `CanjearPremio` no conocen a ningún observador; el panel y Google reaccionan solo por suscripción. Una tarjeta digital nueva es una fábrica nueva (OCP) y el formato de Google queda encerrado en el adaptador (DIP).

### 007 · 2026-11-19 · Claude Code · Día 4: API Express, QR firmado, Supabase y main.ts

- **Prompt:** "Sí a las 5 propuestas, adelante con el plan" (esbuild para Render; QR en dos pasos con códigos usados en la base; claves `CLAVE_CAJA` y `CLAVE_DUENO`; identificar la tarjeta por `token`; `estado_previo` y bloqueo optimista con `version`).
- **Qué propuso la IA:** 8 pasos con pruebas primero y un commit por paso: dependencias aprobadas, cambios al centro (token y QR en dos pasos), `QRDinamicoFirmado`, adaptador Express, repositorios Supabase con contrato compartido, `main.ts`, prueba de humo con el servidor compilado, y documentación. Resultado: 241 pruebas en verde (1 omitida: el contrato contra Supabase real) y 12 comprobaciones en el proceso real.
- **Problemas detectados al auditar el código de la IA (hechos verificables):**
  1. **Pruebas que codificaban el comportamiento viejo:** al pasar a QR de uso único, 2 pruebas de antitrampa fallaron porque reutilizaban el mismo código en varios sellos. El código nuevo era correcto; se corrigieron las pruebas (cada sello usa un código nuevo).
  2. **Error de la IA en un adaptador:** `MemoriaRepositorioCodigosUsados` usaba `Date.now()` para olvidar códigos vencidos, saltándose el puerto `Reloj`. Las pruebas habrían dependido de la fecha real del computador. Se corrigió inyectando el `Reloj`.
  3. **Error de la IA en una prueba:** un `.test.ts` importaba constantes de otro `.test.ts` (ya había pasado el día 3); esta vez se evitó con archivos de ayudas.
  4. **Falla del script de humo, no del servidor:** al terminar, `process.exit()` con conexiones abiertas provocó un `Assertion failed` de Node en Windows y un código de salida erróneo. Se cambió a `process.exitCode`. El log del servidor no mostró errores.
  5. **Límite honesto de la verificación:** los 6 repositorios de Supabase se revisaron con el compilador pero **no se ejecutaron**, porque no hay credenciales. Lo que sí está verificado es que las mismas pruebas de contrato pasan con los repositorios en memoria. Falta correr `npm run test:supabase` con un proyecto real.
  6. **Riesgo conocido que no se resolvió:** `consumir` se llama antes de `guardar`. Si dos escaneos coinciden y `guardar` lanza el conflicto de concurrencia, el código ya quedó gastado y el cliente debe escanear el siguiente (cada 30 s). Es raro y seguro (nunca suma de más), pero es una decisión a defender.
  7. **Decisiones de diseño a revisar:** (a) `catalogoDeEstados.ts` convierte el nombre guardado en la clase con un mapa: es un `switch` disfrazado confinado al borde de persistencia; (b) `crearRepositoriosSupabase` agrupa adaptadores de una misma tecnología y es una micro-composición fuera de `main.ts`; (c) una tarjeta que no vino del repositorio se guarda con `upsert` y reinicia su versión, para poder sembrar datos en pruebas; (d) `CLAVE_DUENO` quedó para el día 6, junto con el panel.
- **Revisión con herramientas:** `grep` sobre `servidor/src`: sin `if`/`switch` por estado, tipo, promoción, dispositivo ni recompensa en `dominio/` y `aplicacion/`. El test de arquitectura ahora vigila también `adaptadores/` (nunca importan `aplicacion/`). `npm run build` genera `dist/main.js` (40 KB) y corre con `node` puro.
- **Seguridad revisada:** el token (192 bits) es el único identificador externo y un 404 no lo repite; las claves se comparan en tiempo constante; `GET /caja/qr` y `POST /canjes` exigen `X-Clave-Caja`; CORS solo acepta los orígenes de `ORIGENES_PERMITIDOS`; el cuerpo se limita a 10 KB; un error inesperado responde 500 genérico; `.env` está en `.gitignore` y la clave de servicio de Supabase nunca va en una web.
- **Corrección manual (a completar por Jorge):** _pendiente: anotar aquí qué cambié yo tras revisar los puntos 5, 6 y 7, y mis resultados al correr `npm run test:supabase` con mi proyecto de Supabase._
- **Justificación:** los controladores solo leen la forma de la petición, llaman un puerto de entrada y responden; el negocio sigue en el dominio. Cambiar de memoria a Supabase o de Express a otro servidor toca solo `adaptadores/` y `main.ts` (DIP), y las pruebas de contrato demuestran que los adaptadores son intercambiables (Liskov).

### 008 · 2026-11-19 · Claude Code · Día 5: webs del cliente (PWA) y de la caja

- **Prompt:** "Sí a las 5 propuestas, adelante con el plan" (Vite + TypeScript sin framework; `jsqr` con respaldo manual; token en el fragmento `#t=`; `nombreCliente` y `recompensa` en la consulta; colores café y crema, PuntoFiel como nombre).
- **Qué propuso la IA:** 7 pasos con pruebas primero y un commit por paso: dependencias aprobadas, enlace PWA con token en el fragmento, `ConsultarTarjeta` ampliada, esqueleto de `clientes/` con lógica pura probada, web del cliente, web de la caja y verificación en el navegador. Resultado: 244 pruebas del servidor y 58 de las webs en verde, y un recorrido real en el navegador integrado.
- **Problemas detectados al auditar el código de la IA (hechos verificables):**
  1. **Dependencia que la IA olvidó listar:** el plan decía "pruebas con Vitest" pero la lista de paquetes aprobada no lo incluía. Se detuvo el trabajo y se preguntó antes de instalarlo (`CLAUDE.md` exige aprobar dependencias nuevas). Para `qrcode` no se instaló `@types/qrcode`: se escribió una declaración local mínima.
  2. **Defecto de la IA en `tarjeta.ts`, encontrado al releer:** cada vez que se volvía a mostrar la tarjeta (por ejemplo al pulsar "Reintentar") se registraba otro intervalo y otro escuchador de `visibilitychange`, y el escuchador no comprobaba que la pantalla siguiera activa. Se corrigió con un único refresco que se detiene solo.
  3. **Defectos visuales encontrados solo al probar en el navegador:** un nombre largo sin espacios se salía de la tarjeta; el botón secundario quedaba con texto café sobre fondo café al pasar el mouse; y el emoji ☕ ignora el color del CSS y se veía violeta sobre café (se cambió por ✓). Ninguna prueba automática lo habría detectado.
  4. **Decisión para no duplicar la regla de negocio:** el botón "Entregar premio" siempre está activo; el servidor rechaza con un 409 y la caja muestra el motivo. Los avisos de "premio disponible" y "bloqueada" los muestra el CSS según `data-estado`, no un `if` en el código.
  5. **Falla probable si no se previene:** si el reloj de la tablet no coincide con el del servidor, el QR parecería vencido y se pediría uno nuevo cada segundo. Se agregó `vencimientoLocal` (función pura con pruebas) que lo detecta, avisa y asume 30 s.
  6. **Desvíos de la definición:** el QR de la caja abre `/?c=<codigo>` y no `/s?c=…&f=…` (una sola página en la raíz evita reglas de reescritura en Cloudflare Pages); el enlace de la tarjeta es `/#t=<token>` y no `/tarjeta?t=…`.
- **Lo que NO se pudo verificar (dicho con franqueza):** (a) la **cámara**, porque el entorno no tiene una real: ni la lectura del QR del cliente por la tablet ni el escaneo con el celular; (b) el **service worker**: el navegador integrado no logra registrar ninguno (ni con registro manual) y no se probó el uso sin internet; solo se comprobó que `sw.js` y el manifiesto son válidos, que se sirven con 200 y que los íconos cargan; (c) la **instalación en iPhone** y el supuesto de que el token en el fragmento sobrevive a "Agregar a inicio"; (d) Supabase, que sigue sin credenciales.
- **Seguridad revisada en el navegador:** un nombre con `<img src=x onerror=…>` se muestra como texto y no se ejecuta (0 imágenes creadas, variable de prueba sin definir); el token queda en el fragmento y la consulta de la dirección vacía; un token inexistente da 404 sin repetirlo; la clave de la caja vive solo en `sessionStorage`; las pantallas usan `textContent` y nunca `innerHTML`.
- **Corrección manual (a completar por Jorge):** _pendiente: anotar aquí qué cambié yo tras revisar los puntos 2, 3 y 6, y mis resultados probando en un celular y una tablet reales (cámara, instalación como app y sin internet)._
- **Justificación:** las pantallas son una capa fina: la lógica que decide (qué mensaje mostrar, cuándo renovar el QR, de dónde leer el token) está en módulos puros con pruebas, y la regla de negocio sigue en un solo lugar, el servidor. Las webs solo conocen la API por HTTP, así que se pueden reemplazar sin tocar el hexágono.

### 009 · 2026-11-22 · Claude Code · Día 6: panel del dueño, configuración de despliegue y CI

- **Prompt:** respuesta por voz de Jorge al plan del día 6: aprobó leer el panel de la base de datos y eliminar `ActualizadorPanel`, las cifras propuestas y la mecánica de despliegue ("me parece bien la 4"); dijo que ya tiene varios proyectos de Supabase; que **no hacen falta diapositivas** (la defensa es explicar muy bien el código y el funcionamiento); y preguntó por las "correcciones manuales" (ver el campo de abajo).
- **Qué propuso la IA:** panel leído de la base de datos con un puerto de lectura `ConsultaResumen`, ruta `GET /panel/resumen` con `CLAVE_DUENO`, página `/panel/`, y para el despliegue un `render.yaml`, cabeceras de Cloudflare Pages, un flujo de GitHub Actions, un script de humo y la guía `docs/02-despliegue.md`. Resultado: 262 pruebas del servidor y 65 de las webs en verde, y el CI pasa en Linux.
- **Problemas detectados al auditar (hechos verificables):**
  1. **Error de diseño de la propia IA, del día 3:** `ActualizadorPanel` contaba los sellos en la memoria del proceso. Eso se pone en cero cada vez que Render gratis se duerme (15 min sin uso). Se descubrió al revisar las restricciones del despliegue antes de construir el panel. Se reemplazó por un puerto de lectura y se **borró** `ActualizadorPanel` con sus pruebas.
  2. **El CI encontró un defecto real que en Windows era invisible:** los `package-lock.json` estaban incompletos (faltaban `@emnapi/core` y `@emnapi/runtime`) y `npm ci` fallaba en Linux. Habría roto también el build de Render. Se regeneraron desde cero; mismas versiones; el CI ahora pasa en los dos trabajos.
  3. **Trampa de Render prevenida:** el build necesita TypeScript y esbuild, que son dependencias de desarrollo; por eso `render.yaml` usa `npm ci --include=dev`.
  4. **Descuido de proceso de la IA:** las pruebas HTTP de `/panel/resumen` se escribieron *después* de la implementación y no en rojo primero. Las pruebas del ayudante de día, del caso de uso y del contrato sí se escribieron antes.
  5. **Inconsistencia en una prueba de la IA:** una prueba esperaba "tarjetas completas" y el código devolvía "4 tarjetas completas"; el número grande ya dice 4, así que se corrigió el código para no repetirlo.
  6. **Orden de las claves:** la clave del dueño debe ser distinta a la de la caja; la API **se niega a arrancar** si son iguales. En el navegador se comprobó que la clave de la caja no abre el panel.
  7. **Control del sistema:** el clasificador de permisos bloqueó una orden mía para cerrar procesos porque mi filtro era demasiado amplio y podía alcanzar procesos ajenos. Se repitió listando primero y cerrando solo los tres PID exactos.
  8. **Primera ejecución real en Supabase (después de este día):** el plan gratis permite solo 2 proyectos activos y no dejaba crear `puntofiel-pruebas`; Jorge eligió pausar `vitrina` (reversible, confirmado por él) para hacer espacio. Al crear el proyecto quedaron apagadas las casillas "dar acceso automático a tablas nuevas" y "RLS automático", por lo que la IA agregó a `schema.sql` permisos explícitos **solo** para `service_role` (la clave pública sigue sin acceso). Error de la IA durante los clics: escribió el nombre del proyecto dos veces y lo corrigió antes de crear. Resultado: las pruebas de contrato pasaron en la primera ejecución real.
- **Revisión con herramientas:** las cabeceras de `_headers` (CSP, `Permissions-Policy`, `nosniff`, `Referrer-Policy`) se verificaron sirviendo el build con un servidor de prueba que aplica esas mismas reglas: **cero violaciones de CSP** en las tres páginas. El script `npm run humo` pasó 10 comprobaciones públicas y 18 con el recorrido completo contra la API local.
- **Lo que NO está verificado (dicho con franqueza):** (a) **Actualizado el mismo día (2026-11-22):** los repositorios de Supabase, incluido `SupabaseConsultaResumen`, **ya se ejecutaron contra una base real** (`puntofiel-pruebas`): 22 de 22 pruebas de contrato (con bloqueo optimista, QR simultáneo y la consulta anidada del panel) y 18 de 18 comprobaciones del recorrido de humo con la API en `PERSISTENCIA=supabase`; (b) el **despliegue real** en Render y Cloudflare Pages: la guía existe pero no se ha ejecutado; (c) que la CSP con `connect-src https://*.onrender.com` funcione con tu dirección real de Render; (d) el arranque en frío de Render.
- **Corrección manual (a completar por Jorge):** _Jorge preguntó qué debía ir en estos campos. Va lo que **tú** cambiaste o decidiste al revisar a la IA, con tus palabras: por ejemplo, las condiciones que pusiste el día 1 (la regla se recibe por parámetro, los sellos sobrantes se conservan, `bloquear()` y `desbloquear()`), que aceptaste mover `ActualizadorTarjetaDigital` a `aplicacion/` o eliminar `ActualizadorPanel`, y los problemas que encuentres al probar en un celular real o con Supabase. No se escriben aquí correcciones que no hiciste: el profesor te puede preguntar por cada una._
- **Justificación:** el panel depende de un puerto (`ConsultaResumen`) y no de Supabase, así que cambiar de base toca solo un adaptador (DIP) y el contrato de pruebas demuestra que memoria y Supabase son intercambiables (Liskov). La configuración de despliegue va en archivos del repositorio (`render.yaml`, `_headers`, `ci.yml`), sin secretos.

### 010 · 2026-11-22 · Claude Code · Despliegue real: Render y Cloudflare Pages

- **Prompt:** "Sí, guíame en Render", "Sí, Cloudflare" y los pasos intermedios de Jorge (iniciar sesión, pegar las 3 claves, aprobar cada permiso de GitHub). La IA operó el navegador integrado y Jorge puso lo secreto.
- **Qué hizo la IA:** conectó el repositorio a Render mediante el Blueprint (`render.yaml`), llenó las variables no secretas, y creó el proyecto de Cloudflare Pages (raíz `clientes`, build `npm run build`, salida `dist`, variables públicas). Después cambió `ORIGENES_PERMITIDOS` y `URL_BASE_WEB` a la dirección real y verificó todo desde fuera.
- **Problemas detectados (hechos verificables):**
  1. **Marcador peligroso evitado:** la guía proponía `https://puntofiel.pages.dev` como valor provisional. Cloudflare reveló que esa dirección **ya pertenece a otra persona** (asignó `puntofiel-8k1.pages.dev`). Se usó `https://pendiente.invalid` y la guía quedó corregida.
  2. **Permiso excesivo por defecto:** GitHub propone instalar la app de Render en "All repositories". Se cambió a "Only select repositories" con solo `PuntoFiel`. En Cloudflare la app ya existía con acceso de escritura a otros dos repositorios; se agregó `PuntoFiel` sin tocar los demás.
  3. **Errores de operación de la IA:** (a) en Supabase escribió dos veces el nombre del proyecto y lo corrigió antes de crearlo; (b) en Render su asignación directa del valor de dos variables no se aplicó, y lo detectó por captura de pantalla (la lectura por código parecía correcta pero mostraba el valor viejo) antes de guardar; lo rehízo escribiendo en el campo; (c) un `Ctrl+A` fuera de un campo seleccionó toda la página; (d) una orden con `sleep` fue bloqueada por el sistema y se reemplazó por un bucle de sondeo.
  4. **El CI ya había evitado un fallo de despliegue:** Cloudflare corre `npm clean-install` y habría fallado con los `package-lock.json` incompletos (ver entrada 009); compiló sin problemas.
- **Verificado desde internet:** la API responde en `/salud`; 10 de 10 comprobaciones públicas, incluido CORS (la web de Cloudflare recibe permiso y un origen ajeno no); las tres páginas y los íconos responden 200; las cabeceras de seguridad (CSP, `Permissions-Policy`, `nosniff`, `Referrer-Policy`, `X-Frame-Options`) llegan como se escribieron; y se creó una tarjeta desde la web publicada: Cloudflare → Render → Supabase, con cero violaciones de CSP.
- **Lo que NO está verificado:** (a) la caja y el panel con las claves reales de producción (son de Jorge; la IA no las vio); (b) la cámara y el escaneo en un celular y una tablet reales; (c) el service worker y la instalación como app; (d) cuánto tarda de verdad el arranque en frío de Render; (e) que el flujo completo (QR de la caja, sello, canje) funcione entre los dos servicios en producción con un dispositivo real.
- **Datos de prueba que quedan en la base:** filas de las pruebas de contrato, el cliente "Prueba de humo" y "Cliente de prueba en producción". Hay que limpiarlas antes de la defensa.
- **Corrección manual (a completar por Jorge):** _pendiente: anotar qué probaste tú con un celular real y las claves de producción, y qué decisiones tomaste (por ejemplo, pausar `vitrina` en Supabase para tener cupo, autorizar cada permiso de GitHub o pedir el cambio de marcador)._
- **Justificación:** desplegar no tocó una línea del dominio ni de los casos de uso: cambiaron `render.yaml`, las variables de entorno y la configuración de Cloudflare. Es la promesa de la arquitectura hexagonal y de `main.ts` como única raíz de composición.

## Errores a vigilar en el código que genere la IA

- Un adaptador que usa `Date.now()` o `new Date()` en vez del puerto `Reloj` (las pruebas dependen de la fecha real).
- Un caso de uso que gasta un código de uso único antes de validar todo lo demás.
- Un controlador que decide por tipo de error con `if` en vez de la tabla de `manejadorDeErrores.ts`.
- Pantallas web que asignan texto de usuario con `innerHTML` (XSS): debe usarse siempre `textContent`.
- Una pantalla web que repite una regla del servidor (por ejemplo, habilitar el botón de canje según el estado de la tarjeta).
- Intervalos o escuchadores de eventos que se vuelven a registrar en cada pantalla sin detener el anterior.
- Datos que deben sobrevivir a un reinicio (contadores, resúmenes) guardados solo en la memoria del proceso: en Render gratis la memoria se pierde al dormirse.
- Un `package-lock.json` generado solo en Windows: `npm ci` puede fallar en Linux (CI, Render). El CI es la prueba.
- Una orden para cerrar procesos con un filtro amplio: listar primero y cerrar solo los PID exactos que se lanzaron.

- Un estado o entidad que crea la `ReglaSellos` en vez de recibirla.

- Un caso de uso o entidad que importa `@supabase/supabase-js` o `express`.
- Controladores con reglas de negocio (`if (tarjeta.sellos >= 10)` dentro de la ruta).
- `switch` por tipo de promoción, estado o dispositivo.
- Subclases que lanzan "no implementado" (rompe Liskov).
- Claves escritas en el código.
