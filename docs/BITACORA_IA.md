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

## Errores a vigilar en el código que genere la IA

- Un estado o entidad que crea la `ReglaSellos` en vez de recibirla.

- Un caso de uso o entidad que importa `@supabase/supabase-js` o `express`.
- Controladores con reglas de negocio (`if (tarjeta.sellos >= 10)` dentro de la ruta).
- `switch` por tipo de promoción, estado o dispositivo.
- Subclases que lanzan "no implementado" (rompe Liskov).
- Claves escritas en el código.
