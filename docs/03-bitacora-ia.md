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
- **Por qué:** Cada patrón reemplaza un `if/switch` que había por tipo, estado, promoción o dispositivo. Así, una promoción, un estado o una tarjeta digital nueva es una clase nueva y no hay que tocar lo que ya funciona (OCP).

### 3 · Estados y reglas: quién decide qué (día 1 y 2)
- **Prompt:** plan del día 1 y del día 2, con 3 a 5 preguntas antes de escribir código.
- **La IA propuso:** dejar abierto quién crea la `ReglaSellos` y valores inventados (cumpleaños = 3 sellos, horario fijo).
- **Problema:** si el estado o `Tarjeta` crean la regla, el dominio elige la promoción (rompe la inversión de dependencias). Los valores no venían de la definición.
- **Mi corrección:** La regla se recibe por parámetro (`tarjeta.sellar(regla)`) y la elige el caso de uso. Los sellos sobrantes se conservan. Los valores inventados quedaron como parámetros, no como constantes escondidas.
- **Por qué:** El dominio no puede elegir la promoción ni inventar valores: si lo hace, depende de decisiones de negocio escondidas (D de SOLID). Recibir la regla por parámetro deja al dominio sin dependencias y fácil de probar.

### 4 · Errores propios de la IA que encontré al revisar
- **Qué pasó:** (a) un adaptador usaba `Date.now()` en vez del puerto `Reloj`; (b) las pruebas de un archivo importaban de otro `.test.ts` y corrían dos veces; (c) un contador de "13 condiciones" salió mal: son 12; (d) `ActualizadorPanel` contaba en memoria y se pierde cuando Render se duerme.
- **Mi corrección:** Se inyectó el `Reloj`, se movieron las constantes, se corrigió el número y se reemplazó el panel por un puerto de lectura de la base.
- **Por qué:** Una prueba que depende del reloj del computador o de la memoria del proceso no es confiable. Con el puerto `Reloj` y con datos en la base, el comportamiento es el mismo en mi computador, en el CI y en Render.

### 5 · El primer sello de un cliente nuevo se perdía (QR y reserva)
- **Prompt:** "No me guardó el sello a la primera, ¿por qué fue?" y mi idea: guardar el código escaneado mientras se llenan los datos, con duración de 20 minutos.
- **La IA propuso:** reservar el código (comprobante firmado) que se gasta al inscribirse y se canjea por el sello.
- **Problema que yo vi:** el QR dura 30 s y de un solo uso; un cliente nuevo tarda más en llenar sus datos.
- **Mi corrección:** Decidí los 20 minutos y que solo se pueda reservar un código de sellar (no uno ya reservado). Quedó en `QRDinamicoFirmado` y `ReservarCodigo`.
- **Por qué:** El QR dura 30 segundos y es de un solo uso por seguridad, pero un cliente nuevo tarda más en llenar sus datos. Un comprobante firmado de 20 minutos permite no perder el primer sello sin debilitar el QR normal.

### 6 · Seguridad y simplicidad de las claves
- **La IA propuso:** dos claves (caja y dueño) y un panel aparte.
- **Mi decisión:** una sola clave de caja y un menú único (Hoy, Estadísticas, Clientes). La IA me advirtió el costo en seguridad y aun así lo pedí así.
- **Mi corrección:** Se eliminó `CLAVE_DUENO`; el panel pasó a `X-Clave-Caja`.
- **Por qué:** Prefiero una sola clave fácil de usar en el mostrador. Sé que dos claves son más seguras, pero para un solo negocio con una caja la simplicidad pesa más; el riesgo lo asumo yo.

### 7 · Velocidad al sellar
- **Prompt:** "Siento que se demora mucho, ¿qué dices?"
- **La IA propuso:** consultas en paralelo y revisar si pagar Render.
- **Problema:** parte de la demora es el arranque en frío de Render gratis, no el código.
- **Mi corrección:** Se hicieron en paralelo las consultas de cliente e historial (8 → 5 consultas seguidas). Sin pagar Render por ahora.
- **Por qué:** Primero se arregla lo que sí es del código (consultas en paralelo) antes de gastar dinero. El arranque en frío es del plan gratis de Render y no se arregla con código.

### 8 · Diagramas que no coincidían con el código
- **Qué pasó:** el diagrama de clases de un compañero tenía miembros que no existen (`metaSellos`, `cambiarEstado`) y mostraba interfaces donde el código tiene clases abstractas. La IA afirmó una vez que era igual al nuestro y estaba equivocada; lo revisé y lo corregí.
- **Mi corrección:** Se rehicieron 4 diagramas con un script que comprueba que cada clase, tipo y método existe en `servidor/src`.
- **Por qué:** El diagrama debe reflejar el código real (criterio 5 de la rúbrica). Un diagrama con miembros que no existen confunde en la defensa, por eso se verifica con un script contra `servidor/src`.

---

## Lo que NO está verificado
- Cámara y escaneo en un celular real con la clave de producción, y el service worker sin internet: lo debo probar yo.

## Errores a vigilar en lo que genera la IA
- Adaptadores con `Date.now()` en vez del `Reloj`.
- `innerHTML` con texto del usuario (usar `textContent`).
- Reglas de negocio en un controlador o en la web.
- `switch` por tipo de promoción, estado o dispositivo.
- Memoria del proceso para datos que deben sobrevivir al reinicio.
