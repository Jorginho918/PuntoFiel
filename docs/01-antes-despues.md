# 01 · Antes y después: de una clase que lo hace todo a la arquitectura hexagonal

> **Versión:** 0.2 · **Fecha:** 2026-11-29 · **Estado:** Actualizado con el código real (adaptadores, QR y Supabase ya implementados)
> **Curso:** IS294 Arquitectura Cliente Servidor (Proyecto Final 1)

> **Resumen para el dueño**
> `antes/SistemaPuntos.ts` es una versión hecha mal a propósito: una sola clase decide con `switch` y `if`, habla directo con la base de datos y con Google, y avisa al cliente al final. Este documento muestra qué principio viola cada bloque y a qué clase de la versión hexagonal se movió. Es evidencia para el criterio 2 de la rúbrica (SOLID: eliminar los bloques condicionales).

## 1. Qué es el "antes"

[`antes/SistemaPuntos.ts`](../antes/SistemaPuntos.ts) tiene 126 líneas y dos métodos (`procesarSello` y `canjear`) con **12 condiciones** (11 `if` / `else if` y 1 `switch`). Compila en modo estricto, pero no forma parte del servidor ni tiene pruebas: no se debe refactorizar. Cada bloque problemático lleva el comentario `VIOLA` con el principio roto.

El "después" vive en `servidor/src/`: en `dominio/` y `aplicacion/` no hay **ningún** `if` ni `switch` que decida por tipo de estado, promoción, dispositivo o recompensa. Los únicos `if` que quedan son comprobaciones de `null`, validaciones de datos y umbrales numéricos (por ejemplo, `>= 10` sellos).

## 2. Tabla bloque por bloque

| # | Antes (en `SistemaPuntos.ts`) | Viola | Después (versión hexagonal) |
| --- | --- | --- | --- |
| 1 | Valida el QR dentro del método (`codigo.startsWith("QR-")`) | SRP, DIP | Puerto `LectorCodigo` (`puertos/salida/LectorCodigo.ts`), implementado por `QRDinamicoFirmado` (QR firmado de un solo uso) |
| 2 | `supabase.from("tarjetas")...` dentro del negocio | DIP | Puerto `RepositorioTarjetas` y sus adaptadores (`MemoriaRepositorioTarjetas` para pruebas y `SupabaseRepositorioTarjetas` en producción) |
| 3 | `if (estado === "bloqueada") throw` | OCP, SRP | **State**: `EstadoTarjeta` con `EstadoActiva`, `EstadoPremioDisponible` y `EstadoBloqueada` |
| 4 | Antitrampa (`hora < 8`) mezclada con el resto | SRP | `PoliticaAntitrampa` (`dominio/`), con sus límites por constructor |
| 5 | `switch (promocion) { case "normal": ... }` | OCP | **Strategy**: `ReglaSellos` con `SelloNormal`, `DobleSello` y `SelloCumpleanos`, elegida por `SelectorDeRegla` |
| 6 | `if (sellos >= 10 && estado === "activa") estado = "premio"` | OCP, SRP | La transición la decide el propio estado: `EstadoActiva.sellar()` devuelve el nuevo estado |
| 7 | `if (dispositivo === "android") ... else ...` al final del método | OCP | **Factory Method**: `FabricaTarjetaDigital` con `FabricaPWA`, `FabricaGoogleWallet` y `FabricaAppleWallet`, elegida por `SelectorDeFabrica` |
| 8 | Llamadas directas a Google y a push dentro de `procesarSello` | SRP, OCP, DIP | **Observer**: `SellarTarjeta` solo publica `SelloAgregado`; reacciona `ActualizadorTarjetaDigital` (y se pueden sumar más observadores sin tocar `SellarTarjeta`) |
| 9 | El formato de Google (`loyaltyObject`) mezclado con el negocio | DIP, SRP | **Adapter**: `GoogleWalletAdapter` es el único que conoce ese formato |
| 10 | `canjear()` con `if / else if` por estado | OCP, SRP | `Tarjeta.canjear()` delega en el estado; `CanjearPremio` solo orquesta |
| 11 | El premio escrito a mano en el código (`return "Café gratis"`) | OCP, LSP | `Recompensa` con `ProductoGratis` y `DescuentoPorcentaje`: se canjea cualquiera igual |
| 12 | Errores como `throw new Error("texto")` | SRP | Errores de dominio con nombre (`TarjetaBloqueadaError`, `LimiteDiarioError`...) que cada capa puede reconocer |

## 3. Qué se gana (para defender)

- **Agregar una promoción** (por ejemplo, triple sello los viernes): antes, editar el `switch` y arriesgarse a romper las demás. Después, **una clase nueva** y una línea en `main.ts`. Ninguna clase existente cambia.
- **Agregar un tipo de tarjeta** (por ejemplo, Apple Wallet): ya está demostrado con `FabricaAppleWallet`, que se agrega a la lista del `SelectorDeFabrica` sin modificar nada (prueba `selector-fabrica.test.ts`).
- **Cambiar de base de datos**: antes, reescribir el negocio. Después, un adaptador nuevo que implementa `RepositorioTarjetas`.
- **Probar sin infraestructura**: antes, imposible sin Supabase ni Google. Después, más de 300 pruebas con repositorios y un cliente de Google en memoria, y las mismas pruebas de contrato sirven para la memoria y para Supabase.
- **Que Google falle**: antes, el cliente veía el error y quizá perdía el sello. Después, el sello ya está guardado y el fallo del observador solo se registra.

## 4. Cómo mostrarlo en la defensa

1. Abrir `antes/SistemaPuntos.ts` y señalar los comentarios `VIOLA` uno por uno.
2. Abrir `servidor/src/aplicacion/SellarTarjeta.ts`: solo orquesta, no decide nada por tipo.
3. Correr `npm test` en `servidor/` y mostrar `test/arquitectura/limites.test.ts`: el dominio no importa nada de afuera.
4. En vivo: crear una regla nueva (`TripleSelloViernes`) y mostrar que no se modifica ninguna clase existente.
