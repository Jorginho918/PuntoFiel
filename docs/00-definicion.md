# 00 · Definición del proyecto PuntoFiel

> **Versión:** 0.7 · **Fecha:** 2026-11-22 · **Estado:** Aprobado para empezar (día 6: panel del dueño leído de la base de datos y configuración de despliegue)
> **Curso:** IS294 Arquitectura Cliente Servidor (Proyecto Final 1) · TypeScript

> **Resumen para el dueño**
> PuntoFiel (nombre provisional) es un sistema de tarjetas de fidelización por sellos para un negocio pequeño: el cliente se inscribe, suma sellos al escanear un QR que cambia cada 30 segundos en la caja y canjea un premio al completar 10. La tarjeta se guarda en Google Wallet (Android) o como app web instalable (iPhone). El estilo arquitectónico principal es **hexagonal**, con SOLID y cuatro patrones GoF (Strategy, State, Observer, Factory Method) más Adapter. Es una versión recortada del producto real "Tarjetas de fidelización": un solo negocio, sin NFC obligatorio y sin aprobación de Google.

## 1. Alcance y requisitos

El sistema cubre un solo negocio ("Angelo", heladería de helado de yogurt; el premio es "Un vaso de 8 Oz gratis" a los 10 sellos) con tres clientes que le hablan a una API: la tarjeta del cliente, la web del cajero y el panel del dueño.

**Dentro del alcance**

- Inscripción del cliente (nombre, teléfono, autorización de datos) y creación de su tarjeta.
- Sumar sellos con el QR dinámico de la caja (firma + vencimiento de 30 s + uso único).
- Reglas de sellos intercambiables: normal, doble sello (martes) y cumpleaños.
- Estados de la tarjeta: Activa, Premio disponible, Bloqueada.
- Canje del premio por el cajero.
- Tarjeta en Google Wallet (modo demo) y tarjeta web instalable (PWA) con notificación push.
- Estadísticas del negocio (menú desplegable de la caja, arriba a la derecha; se entra con la misma clave de la caja y no hay clave aparte; las direcciones viejas `/panel/` y `/caja/panel/` redirigen a `/caja/`). Tiene tres pantallas: **Hoy** (clientes totales y nuevos de hoy, sellos y visitas de hoy, canjes de hoy y totales, premios por entregar y los últimos 10 canjes con el nombre del cliente), **Estadísticas** (sellos, visitas, canjes y clientes nuevos de los últimos 7 días, con barras) y **Clientes** (lista de los 50 más recientes con sellos, estado de la tarjeta y última visita, con buscador por nombre o teléfono). Lee de la base de datos y se refresca solo cada 30 s.
- Antes/después: versión con `if/switch` masivos y versión refactorizada.

**Fuera del alcance (adaptador "de ejemplo" o fase 2)**

- Varios negocios y separación de datos por negocio.
- Apple Wallet real (requiere cuenta paga de Apple).
- NFC con NTAG 424 DNA (opcional: NTAG215 solo si sobra tiempo).
- Aprobación de Google para publicar a todos los usuarios.

**Requisitos de la rúbrica (Proyecto Final 1, 100 pts)**

| # | Criterio | Puntos | Cómo lo cumplimos |
| --- | --- | --- | --- |
| 1 | Estilo arquitectónico | 30 | Hexagonal estricta: el dominio no importa nada de afuera |
| 2 | SOLID | 25 | SRP, OCP y LSP con clases abstractas; cero `if/switch` por tipo |
| 3 | Patrones GoF (mínimo 3) | 20 | Strategy, State, Observer, Factory Method (+ Adapter) |
| 4 | Uso crítico de IA | 20 | `BITACORA_IA.md` con prompts, errores y correcciones manuales |
| 5 | UML y defensa | 15 | Diagrama de clases + diagrama hexagonal fieles al código; repo ordenado |

Pedido verbal del profesor: arquitectura N capas, arquitectura hexagonal y definir en qué servidor se monta.

## 2. Estilo arquitectónico

El estilo principal es la **arquitectura hexagonal (puertos y adaptadores)**; N capas es solo la vista física de cómo se despliega.

Diagramas (fuente Mermaid + SVG + PNG, comprobados contra el código): [hexagonal](diagramas/01-hexagonal.png), [clases del dominio](diagramas/02-clases-dominio.png) y [clases de la aplicación y los patrones](diagramas/03-clases-aplicacion.png) y [código QR y reserva](diagramas/04-clases-qr.png).

**Por qué hexagonal**

- El negocio (sellos, premios, estados) es lo estable; lo que cambia es la tecnología: QR hoy, NFC mañana; tarjeta web hoy, Google y Apple Wallet después; Supabase hoy, otra base mañana.
- Cada tecnología entra como un adaptador nuevo sin tocar el dominio. Eso se demuestra en vivo en la defensa.
- Permite probar el dominio con repositorios en memoria, sin base de datos.

**Reglas de límites (se revisan en cada commit)**

1. `dominio/` no importa nada de `aplicacion/`, `adaptadores/` ni librerías externas (Express, Supabase, Google).
2. `aplicacion/` solo conoce el dominio y los puertos (interfaces).
3. `adaptadores/` implementan los puertos; nadie del centro los conoce por nombre.
4. El único lugar que arma todo (crea adaptadores y los inyecta) es `main.ts` (composición).
5. Los controladores HTTP no tienen reglas de negocio: reciben, llaman un caso de uso y responden.

**Estructura de carpetas del servidor**

```
servidor/src/
├── dominio/        Tarjeta, estados, reglas de sellos, recompensas, eventos
├── aplicacion/     casos de uso: Inscribir, Sellar, Canjear, ConsultarTarjeta
├── puertos/        entrada (casos de uso) y salida (repositorios, lectores, generadores, notificadores)
├── adaptadores/
│   ├── http/            controladores Express
│   ├── persistencia/    Supabase y memoria
│   ├── lectores/        QR dinámico, QR del cliente, NFC (opcional)
│   ├── tarjetas/        Google Wallet, PWA, Apple (ejemplo)
│   └── notificaciones/  push web, actualización de Wallet, panel
└── main.ts         composición (inyección de dependencias)
```

**Vista N capas (despliegue)**

| Capa | Qué contiene | Dónde corre |
| --- | --- | --- |
| Presentación | Tarjeta del cliente (PWA), web del cajero, panel del dueño | Navegador del celular o tablet |
| Servicio | API REST (adaptadores HTTP + aplicación + dominio) | Render |
| Datos | PostgreSQL | Supabase |
| Externos | Google Wallet API, servicio de push del navegador | Google / navegador |

## 3. Flujos principales

Tres flujos cubren todo el sistema; los tres pasan siempre por la API, nunca del navegador a la base de datos.

**3.1 Inscripción**

1. El cliente escanea el QR fijo del mostrador y abre la web (`/`). Sin tarjeta guardada, la web muestra el formulario de inscripción.
2. Escribe nombre y teléfono (y, opcional, su cumpleaños) y acepta la autorización de datos (Ley 1581).
3. `POST /clientes` → caso de uso `InscribirCliente` crea Cliente + Tarjeta (estado Activa, 0 sellos, token opaco).
4. `FabricaTarjetaDigital` elige la tarjeta según el dispositivo: botón "Agregar a Google Wallet" (Android) o PWA instalable (iPhone).
5. La web guarda el `token` en el navegador y lo deja en el fragmento de la dirección (`/#t=<token>`). El fragmento nunca viaja al servidor y sobrevive a la instalación como app en iPhone, que usa un almacenamiento separado de Safari. Quien ya tiene tarjeta y abre otro navegador la recupera pegando ese enlace.

**3.2 Sumar un sello (QR dinámico)**

1. La tablet de la caja (`/caja/`, con la clave `X-Clave-Caja`) pide `GET /caja/qr` un poco antes de que venza el código anterior (cada 30 s) y dibuja un QR con una dirección que lleva el código firmado, con vencimiento y número único. Si la hora de la tablet no coincide con la del servidor, lo avisa y asume 30 s de vigencia.
2. El cliente lo escanea con la cámara normal de su celular y se abre `/?c=<codigo>`. La web lee el `token` guardado, llama a la API y muestra el resultado; después quita `c` de la dirección para que recargar no reenvíe un código ya usado. Si el cliente escanea sin tener tarjeta, se registra y el sello se aplica solo si el QR sigue vigente.
3. `POST /sellos {token, codigo}` → `QRDinamicoFirmado` **verifica** firma y vencimiento sin gastar el código. El código solo se **consume** (uso único) cuando el sello ya es válido: una tarjeta bloqueada o un rechazo antitrampa no queman el QR.
4. `SellarTarjeta` busca la tarjeta y le pide al estado actual que selle; la regla vigente (Strategy) dice cuántos sellos suma.
5. Se guarda la tarjeta y se publica el evento `SelloAgregado`.
6. Los observadores reaccionan **después de responder** (el cliente no espera a que terminen; si uno falla, se registra y el sello ya está guardado): actualizan Google Wallet y envían push ("Vas 6/10"). El panel del dueño **no** es un observador: lee las cifras de la base de datos, porque un contador en la memoria de la API se pondría en cero cada vez que Render se duerme.
7. Si llega a 10, la tarjeta pasa a Premio disponible.

**3.3 Canjear el premio**

1. El cliente muestra el QR de su `token` (en su tarjeta); el cajero lo escanea con la cámara de la tablet (`jsQR`) o pega el código o el enlace, ve el nombre, los sellos y el premio (`GET /tarjetas/:token`) y pulsa "Entregar premio". El botón siempre está activo: la regla vive solo en el servidor y, si no hay premio, el mensaje explica el motivo.
2. `POST /canjes` → `CanjearPremio` pide al estado que canjee: solo Premio disponible lo permite.
3. Se descuentan 10 sellos, se registra el canje y la tarjeta vuelve a Activa.
4. Evento `PremioCanjeado` → mismos observadores.

**Reglas antitrampa:** máximo 1 sello cada 10 minutos por tarjeta, máximo 3 al día y solo en horario de atención (valores provisionales).

## 4. Modelo de dominio y clases

El dominio tiene 4 entidades y 3 jerarquías polimórficas; ninguna clase sabe de HTTP, base de datos ni Google.

**Entidades**

| Clase | Responsabilidad única | Datos principales |
| --- | --- | --- |
| `Cliente` | Identificar a la persona y su autorización de datos | id, nombre, teléfono, fechaAutorizacion, fechaNacimiento (opcional, para la promoción de cumpleaños) |
| `Tarjeta` | Llevar los sellos y delegar reglas a su estado | id, clienteId, sellos, token, estado |
| `MovimientoSello` | Registrar cada sello (historial, antitrampa) | tarjetaId, cantidad, fecha, origen |
| `Canje` | Registrar cada premio entregado | tarjetaId, recompensa, fecha |

**Jerarquías (clases abstractas + polimorfismo)**

| Clase abstracta | Subclases | Patrón |
| --- | --- | --- |
| `EstadoTarjeta` | `EstadoActiva`, `EstadoPremioDisponible`, `EstadoBloqueada` | State |
| `ReglaSellos` | `SelloNormal`, `DobleSello`, `SelloCumpleanos` | Strategy |
| `Recompensa` | `ProductoGratis`, `DescuentoPorcentaje` | LSP (se canjea cualquiera igual) |

**Casos de uso (capa de aplicación)**

| Caso de uso | Qué hace |
| --- | --- |
| `InscribirCliente` | Crea cliente y tarjeta; pide la tarjeta digital a la fábrica |
| `SellarTarjeta` | Valida el código, aplica la regla, guarda y publica `SelloAgregado` |
| `CanjearPremio` | Canjea si el estado lo permite y publica `PremioCanjeado` |
| `ConsultarTarjeta` | Devuelve sellos, estado e historial |

**Eventos de dominio:** `SelloAgregado`, `PremioDisponible`, `PremioCanjeado`, `TarjetaBloqueada`.

## 5. Patrones de diseño (GoF)

Se usan cuatro patrones principales más Adapter; cada uno resuelve un problema concreto del proyecto.

| Patrón | Dónde | Problema que resuelve | Sin el patrón habría… |
| --- | --- | --- | --- |
| **State** | `Tarjeta` + `EstadoTarjeta` (Activa, PremioDisponible, Bloqueada) | Lo que se puede hacer con la tarjeta depende de su estado | `if (estado == 'bloqueada') ... else if (sellos >= 10) ...` en cada caso de uso |
| **Strategy** | `ReglaSellos` (Normal, Doble, Cumpleaños) elegida por un `SelectorDeRegla` | El dueño cambia promociones sin tocar el código de sellar | Un `switch (promocion)` que crece con cada promo nueva |
| **Observer** | `PublicadorEventos` + suscriptores (`ActualizadorTarjetaDigital`, antes `ActualizadorWallet`; `NotificadorPush` queda como extra opcional) | Al sumar un sello reaccionan varios sistemas sin que `SellarTarjeta` los conozca | `SellarTarjeta` llamando a Google, push y panel: acoplado y sin SRP |
| **Factory Method** | `FabricaTarjetaDigital` crea `TarjetaGoogleWallet`, `TarjetaPWA` o `TarjetaAppleWallet` | Elegir la tarjeta correcta según el dispositivo en un solo lugar | `if (android) ... else if (iphone) ...` repetido en inscripción y actualización |
| **Adapter** (bonus) | `GoogleWalletAdapter` envuelve la API REST de Google | La API externa tiene su propio formato (JWT, `loyaltyObject`) que no debe entrar al dominio | El dominio lleno de JSON de Google |

**Cómo se combinan en "sumar un sello":** el lector (puerto) entrega el código → `Tarjeta.sellar()` delega en su **estado** → el estado pide la cantidad a la **estrategia** vigente → se publica el evento a los **observadores** → el observador de Wallet usa la tarjeta creada por la **fábrica**, que habla con Google a través del **adapter**.

**Para la defensa:** State es el más vistoso. Mostrar que `EstadoBloqueada.sellar()` lanza un error sin un solo `if` en `Tarjeta`.

## 6. Principios SOLID

| Principio | Dónde se ve | Cómo se demuestra en la defensa |
| --- | --- | --- |
| **S** Responsabilidad única | Controlador, caso de uso, repositorio, notificador separados | Cada clase tiene un solo motivo para cambiar |
| **O** Abierto/Cerrado | `ReglaSellos`, `EstadoTarjeta`, lectores, tarjetas digitales | Agregar `TripleSelloViernes` sin modificar ninguna clase existente |
| **L** Sustitución de Liskov | Cualquier `Recompensa`, `ReglaSellos` o `TarjetaDigital` funciona donde se espera la clase padre | Cambiar `TarjetaGoogleWallet` por `TarjetaPWA` y todo sigue igual |
| **I** Segregación de interfaces | Puertos pequeños: `LectorCodigo`, `RepositorioTarjetas`, `PublicadorEventos`; interfaces por rol | Ningún adaptador implementa métodos que no usa |
| **D** Inversión de dependencias | Casos de uso reciben puertos por el constructor; `main.ts` inyecta adaptadores | Correr las pruebas con repositorios en memoria sin Supabase |

**Antes y después (requisito de la rúbrica)**

El repositorio incluye `antes/SistemaPuntos.ts`: una sola clase que recibe la petición, decide con `switch` por promoción y con `if` por estado, guarda en Supabase y envía la notificación. Al lado se documenta qué principio viola cada bloque y a qué clase de la versión hexagonal se movió.

| Antes (un bloque) | Viola | Después |
| --- | --- | --- |
| `switch (promocion)` | OCP | `ReglaSellos` + subclases (Strategy) |
| `if (estado == ...)` | OCP, SRP | `EstadoTarjeta` + subclases (State) |
| `supabase.from('tarjetas')` dentro del negocio | DIP | Puerto `RepositorioTarjetas` + adaptador |
| Llamadas a Google y push al final del método | SRP | Observer + suscriptores |
| `if (android) ... else ...` | OCP | `FabricaTarjetaDigital` (Factory Method) |

## 7. Puertos, adaptadores y endpoints

**Puertos de salida y sus adaptadores**

| Puerto (interfaz) | Adaptador principal | Adaptador alterno |
| --- | --- | --- |
| `RepositorioTarjetas` | `SupabaseRepositorioTarjetas` | `MemoriaRepositorioTarjetas` (pruebas) |
| `RepositorioClientes` | `SupabaseRepositorioClientes` | `MemoriaRepositorioClientes` |
| `LectorCodigo` (`verificar` y `consumir`) | `QRDinamicoFirmado` | `LectorQRCliente`, `LectorNFCSimple` (opcional) |
| `GeneradorCodigoCaja` | `QRDinamicoFirmado` (HMAC-SHA256 + vencimiento 30 s; formato `v1.<número>.<vence>.<firma>`) | — |
| `RepositorioCodigosUsados` | `SupabaseRepositorioCodigosUsados` (la clave primaria hace atómico el uso único) | `MemoriaRepositorioCodigosUsados` |
| `TarjetaDigital` (creada por la fábrica) | `TarjetaGoogleWallet` + `GoogleWalletAdapter` | `TarjetaPWA`, `TarjetaAppleWallet` (ejemplo) |
| `PublicadorEventos` | `PublicadorEnMemoria` (los observadores se suscriben por clase de evento; si uno falla, se registra y los demás siguen) | — |
| `ObservadorDeEventos` | `ActualizadorTarjetaDigital` | — |
| `ConsultaResumen` (lectura para el panel) | `SupabaseConsultaResumen` | `MemoriaConsultaResumen` |
| `RegistroErrores` | registro por consola (día 4) | doble de pruebas |
| `RepositorioTarjetasDigitales` | `SupabaseRepositorioTarjetasDigitales` | `MemoriaRepositorioTarjetasDigitales` (recuerda el tipo de tarjeta digital de cada tarjeta) |
| `Reloj` | `RelojSistema` | `RelojFijo` (pruebas de horario y vencimiento) |
| `RepositorioMovimientos` | `SupabaseRepositorioMovimientos` | `MemoriaRepositorioMovimientos` (historial y antitrampa) |
| `RepositorioCanjes` | `SupabaseRepositorioCanjes` | `MemoriaRepositorioCanjes` |
| `GeneradorIdentificadores` | `GeneradorUuid` | generador secuencial (pruebas) |

Todos los puertos de salida devuelven `Promise`, porque Supabase es asíncrono; así los casos de uso no cambian el día que se conecte la base real. Los repositorios en memoria guardan y devuelven copias para que las pruebas detecten un `guardar()` olvidado.

**Puertos de entrada:** los cuatro casos de uso. Los controladores HTTP solo los llaman.

**Endpoints de la API**

| Método y ruta | Quién lo usa | Caso de uso |
| --- | --- | --- |
| `POST /clientes` | Cliente | InscribirCliente |
| `GET /tarjetas/:token` | Cliente y cajero (devuelve sellos, estado, historial, `nombreCliente` y `recompensa`) | ConsultarTarjeta |
| `GET /tarjetas/:token/wallet` | Cliente | Enlace firmado "Agregar a Google Wallet" (día 7) |
| `GET /caja/qr` | Tablet de la caja (clave `X-Clave-Caja`) | GenerarCodigoCaja |
| `POST /codigos/reservar` | Cliente nuevo (escaneó antes de tener tarjeta) | ReservarCodigo |
| `POST /sellos` | Cliente (tras escanear; acepta el código de la caja o un comprobante de reserva) | SellarTarjeta |
| `POST /canjes` | Cajero (clave `X-Clave-Caja`) | CanjearPremio |
| `GET /panel/resumen` | Caja (clave `X-Clave-Caja`; es la misma clave de la caja, no hay clave del dueño) | ConsultarResumenPanel |
| `GET /panel/estadisticas` | Caja (clave `X-Clave-Caja`) | ConsultarEstadisticasPanel |
| `GET /panel/clientes?buscar=` | Caja (clave `X-Clave-Caja`) | ListarClientesPanel |
| `GET /salud` | Render (comprobación de vida) | — |

**Cómo se identifica quién llama.** Hacia afuera la tarjeta se identifica con su `token` secreto (192 bits), nunca con su `id` interno. El cliente guarda su token; el cajero lo escanea del celular del cliente. La tablet y el cajero se identifican con la clave `CLAVE_CAJA` en el encabezado `X-Clave-Caja`, y con esa misma clave se ven también las estadísticas del negocio (decisión del dueño: una sola clave; antes se había pensado una `CLAVE_DUENO` aparte). Un token inexistente responde 404 sin repetir el token recibido.

**Códigos de error.** Los errores de dominio se traducen a HTTP con una tabla (`manejadorDeErrores.ts`): 400 datos o código inválidos, 401 sin clave, 403 tarjeta bloqueada o fuera de horario, 404 no existe, 409 sin premio o conflicto de concurrencia, 429 antitrampa. Un error inesperado devuelve 500 genérico y se registra sin detalles para el cliente.

**Concurrencia.** `tarjetas.version` implementa bloqueo optimista: si dos escaneos modifican la misma tarjeta a la vez, el segundo recibe `ConflictoDeConcurrenciaError` (409) en vez de perder un sello.
| `GET /panel/resumen` | Dueño | Clientes, sellos del día, canjes |
| `POST /push/suscripcion` | Cliente (PWA) | Registrar notificaciones push |

## 8. Tecnología y despliegue

| Parte | Tecnología | Dónde se monta |
| --- | --- | --- |
| API | Node.js + Express + TypeScript | Render (plan gratis) |
| Base de datos | PostgreSQL | Supabase (plan gratis) |
| Tarjeta del cliente (`/`), web de la caja (`/caja/`) y, el día 6, el panel | Vite + TypeScript **sin framework**, PWA con manifiesto y service worker; `qrcode` dibuja los QR y `jsqr` los lee con la cámara | Cloudflare Pages |
| Google Wallet | Google Wallet API en modo demo | Consola de Google Pay & Wallet |
| Notificaciones | Web Push (VAPID) | Navegador del cliente |
| Pruebas | Vitest, con adaptadores en memoria | Local y GitHub Actions |
| Repositorio | GitHub (monorepo: `servidor/`, `clientes/`, `docs/`) | GitHub |

- Render gratis apaga el servicio tras 15 minutos sin uso y tarda 30 a 60 s en despertar: abrir la app 2 minutos antes de la defensa.
- Google Wallet en modo demo solo funciona para las cuentas de prueba: agregar los Gmail del profesor y de los compañeros. Las tarjetas muestran "[TEST ONLY]".
- Google Wallet no existe en iPhone: ahí se usa la PWA.
- Claves (Google, Supabase, firma del QR, VAPID) solo en variables de entorno, nunca en el repositorio.

## 9. Plan de trabajo

Se construye primero lo que da puntos (dominio, patrones, bitácora, UML) y después los extras visibles (Wallet, push, NFC).

1. Jue 19 nov: repositorio, carpetas, `BITACORA_IA.md`; `Tarjeta` + State con pruebas.
2. Vie 20 nov: Strategy, `Recompensa`, casos de uso con adaptadores en memoria y pruebas.
3. Sáb 21 nov: Observer, Factory Method y `antes/SistemaPuntos.ts`.
4. Dom 22 nov: adaptadores reales: Supabase, Express y QR dinámico.
5. Lun 23 nov: tarjeta del cliente (PWA) y web del cajero.
6. Mar 24 nov: panel del dueño y despliegue (Render, Supabase, Cloudflare Pages).
7. Mié 25 nov: Google Wallet en modo demo.
8. Jue 26 nov: diagramas UML (Mermaid + SVG + PNG); push si alcanza.
9. Vie 27 nov: revisión de límites hexagonales, README y bitácora pulida.
10. Sáb 28 nov: ensayo de la defensa y colchón.

Si la entrega es a 1 semana, se recorta en este orden: NFC, push, Google Wallet. Lo que da puntos (fases 1 a 4, UML y bitácora) no se recorta.

**Entregables**

- [ ] Repositorio en GitHub ordenado (`servidor/`, `clientes/`, `docs/`) con README.
- [ ] Código hexagonal con SOLID y los 5 patrones.
- [ ] `antes/SistemaPuntos.ts` y la tabla de antes/después.
- [ ] `docs/BITACORA_IA.md` completa.
- [ ] Diagrama UML de clases y diagrama hexagonal (fuente Mermaid + SVG + PNG), fieles al código.
- [ ] Pruebas del dominio con adaptadores en memoria.
- [ ] Demo desplegada (Render + Supabase + Cloudflare Pages).
- [ ] Guion de la defensa.

**Decidido:** individual · TypeScript · entrega en 1 a 2 semanas.

**Pendiente**

- [ ] Fecha exacta de entrega.
- [ ] ¿La defensa necesita diapositivas? (confirmar con el profesor)
- [ ] ¿El nombre queda "PuntoFiel"?

## Cliente nuevo que escanea antes de tener tarjeta (reserva de código)

El código del QR de la caja vive 30 segundos y llenar el formulario de inscripción toma más. Para que el primer sello no se pierda:

1. La web detecta que no hay tarjeta y llama a `POST /codigos/reservar` con el código escaneado.
2. `ReservarCodigo` pide al puerto `ReservadorCodigo` (lo implementa `QRDinamicoFirmado`) que **gaste el código** (nadie más lo puede usar) y entregue un **comprobante firmado `r1`** que dura **20 minutos** (`MINUTOS_RESERVA_CODIGO`).
3. Al terminar de crear la tarjeta, la web sella con el comprobante: `SellarTarjeta` no cambia, porque `LectorCodigo.verificar` lee los dos formatos (`v1` y `r1`).

Medidas de seguridad: solo se reserva un código vigente de la caja (nunca un comprobante, para no alargar una reserva sin fin); el comprobante sirve una sola vez; la versión entra en la firma (un `v1` no se hace pasar por `r1`); y al sellar se aplican las mismas reglas de horario y antitrampa.
