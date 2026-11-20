# Bitácora de uso de IA

> **Versión:** 0.1 · **Fecha:** 2026-11-19 · **Estado:** En curso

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

## Errores a vigilar en el código que genere la IA

- Un caso de uso o entidad que importa `@supabase/supabase-js` o `express`.
- Controladores con reglas de negocio (`if (tarjeta.sellos >= 10)` dentro de la ruta).
- `switch` por tipo de promoción, estado o dispositivo.
- Subclases que lanzan "no implementado" (rompe Liskov).
- Claves escritas en el código.
