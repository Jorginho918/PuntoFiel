# Bitácora de uso de IA

---

### 1 · Lógica de negocio en la base de datos (hexagonal)
- **Prompt:** "Mira mi proyecto de tarjetas de fidelización y dime si sirve para este proyecto."
- **La IA propuso:** dejar sellar y canjear como funciones SQL en Postgres.
- **Problema:** la regla de negocio queda amarrada a la base de datos; el dominio dependería de Postgres.
- **Mi corrección:** La lógica pasó a los casos de uso `SellarTarjeta` y `CanjearPremio` y a la entidad `Tarjeta`; la base solo guarda por el puerto `RepositorioTarjetas`.
- **Por qué:** El centro no debe conocer la tecnología de persistencia.

### 2 · Faltaban patrones y había `if/switch` por tipo (SOLID y GoF)
- **Prompt:** "Mira la rúbrica y dime si nos toca colocar algo más."
- **La IA propuso:** SOLID y capas, sin patrones GoF identificados.
- **Problema:** la rúbrica pide mínimo 3 patrones justificados.
- **Mi corrección:** Se agregaron 5: State (estado de la tarjeta), Strategy (reglas de sellos), Observer (reacciones a eventos), Factory Method (tarjeta digital) y Adapter (Google Wallet). Cada uno reemplaza un `if/switch`. Se dejó `antes/SistemaPuntos.ts` como la versión "mala" a propósito.
- **Por qué:** [escribe aquí]

### 3 · Estados y reglas: quién decide qué (día 1 y 2)
- **Prompt:** plan del día 1 y del día 2, con 3 a 5 preguntas antes de escribir código.
- **La IA propuso:** dejar abierto quién crea la `ReglaSellos` y valores inventados (cumpleaños = 3 sellos, horario fijo).
- **Problema:** si el estado o `Tarjeta` crean la regla, el dominio elige la promoción (rompe la inversión de dependencias). Los valores no venían de la definición.
- **Mi corrección:** La regla se recibe por parámetro (`tarjeta.sellar(regla)`) y la elige el caso de uso. Los sellos sobrantes se conservan. Los valores inventados quedaron como parámetros, no como constantes escondidas.
- **Por qué:** [escribe aquí]

### 4 · Errores propios de la IA que encontré al revisar
- **Qué pasó:** (a) un adaptador usaba `Date.now()` en vez del puerto `Reloj`; (b) las pruebas de un archivo importaban de otro `.test.ts` y corrían dos veces; (c) un contador de "13 condiciones" salió mal: son 12; (d) `ActualizadorPanel` contaba en memoria y se pierde cuando Render se duerme.
- **Mi corrección:** Se inyectó el `Reloj`, se movieron las constantes, se corrigió el número y se reemplazó el panel por un puerto de lectura de la base.
- **Por qué:** [escribe aquí]

### 5 · El primer sello de un cliente nuevo se perdía (QR y reserva)
- **Prompt:** "No me guardó el sello a la primera, ¿por qué fue?" y mi idea: guardar el código escaneado mientras se llenan los datos, con duración de 20 minutos.
- **La IA propuso:** reservar el código (comprobante firmado) que se gasta al inscribirse y se canjea por el sello.
- **Problema que yo vi:** el QR dura 30 s y de un solo uso; un cliente nuevo tarda más en llenar sus datos.
- **Mi corrección:** Decidí los 20 minutos y que solo se pueda reservar un código de sellar (no uno ya reservado). Quedó en `QRDinamicoFirmado` y `ReservarCodigo`.
- **Por qué:** [escribe aquí]

### 6 · Seguridad y simplicidad de las claves
- **La IA propuso:** dos claves (caja y dueño) y un panel aparte.
- **Mi decisión:** una sola clave de caja y un menú único (Hoy, Estadísticas, Clientes). La IA me advirtió el costo en seguridad y aun así lo pedí así.
- **Mi corrección:** Se eliminó `CLAVE_DUENO`; el panel pasó a `X-Clave-Caja`.
- **Por qué:** [escribe aquí]

### 7 · Velocidad al sellar
- **Prompt:** "Siento que se demora mucho, ¿qué dices?"
- **La IA propuso:** consultas en paralelo y revisar si pagar Render.
- **Problema:** parte de la demora es el arranque en frío de Render gratis, no el código.
- **Mi corrección:** Se hicieron en paralelo las consultas de cliente e historial (8 → 5 consultas seguidas). Sin pagar Render por ahora.
- **Por qué:** [escribe aquí]

### 8 · Diagramas que no coincidían con el código
- **Qué pasó:** el diagrama de clases de un compañero tenía miembros que no existen (`metaSellos`, `cambiarEstado`) y mostraba interfaces donde el código tiene clases abstractas. Yo mismo afirmé una vez que era igual al mío y estaba equivocado.
- **Mi corrección:** Se rehicieron 4 diagramas con un script que comprueba que cada clase, tipo y método existe en `servidor/src`.
- **Por qué:** [escribe aquí]

---

## Lo que NO está verificado
- Cámara y escaneo en un celular real con la clave de producción, y el service worker sin internet: lo debe probar Jorge.

## Errores a vigilar en lo que genera la IA
- Adaptadores con `Date.now()` en vez del `Reloj`.
- `innerHTML` con texto del usuario (usar `textContent`).
- Reglas de negocio en un controlador o en la web.
- `switch` por tipo de promoción, estado o dispositivo.
- Memoria del proceso para datos que deben sobrevivir al reinicio.
