import { describe, expect, it } from "vitest";
import type { RespuestaSello, RespuestaTarjeta } from "../src/compartido/api";
import { aplicarSello, guardarTarjeta, leerTarjeta } from "../src/compartido/tarjetaGuardada";
import type { Almacen } from "../src/compartido/token";

class AlmacenEnMemoria implements Almacen {
  readonly datos = new Map<string, string>();
  getItem(clave: string): string | null {
    return this.datos.get(clave) ?? null;
  }
  setItem(clave: string, valor: string): void {
    this.datos.set(clave, valor);
  }
  removeItem(clave: string): void {
    this.datos.delete(clave);
  }
}

class AlmacenBloqueado implements Almacen {
  getItem(): string | null {
    throw new DOMException("bloqueado", "SecurityError");
  }
  setItem(): void {
    throw new DOMException("bloqueado", "QuotaExceededError");
  }
  removeItem(): void {
    throw new DOMException("bloqueado", "SecurityError");
  }
}

const TARJETA: RespuestaTarjeta = {
  tarjetaId: "t-1",
  clienteId: "c-1",
  nombreCliente: "Ana",
  recompensa: "Café gratis",
  sellos: 2,
  estado: "activa",
  sellosParaPremio: 10,
  historial: [{ cantidad: 1, fecha: "2026-11-22T14:00:00.000Z", origen: "qr" }],
};

describe("tarjeta guardada para mostrarla al instante", () => {
  it("guarda y lee la tarjeta del mismo token", () => {
    const almacen = new AlmacenEnMemoria();
    guardarTarjeta(almacen, "token-a", TARJETA);
    expect(leerTarjeta(almacen, "token-a")).toEqual(TARJETA);
  });

  it("no entrega la tarjeta guardada de otro token (otra persona en el mismo celular)", () => {
    const almacen = new AlmacenEnMemoria();
    guardarTarjeta(almacen, "token-a", TARJETA);
    expect(leerTarjeta(almacen, "token-b")).toBeNull();
  });

  it("si no hay nada guardado, o lo guardado está dañado, devuelve null", () => {
    const almacen = new AlmacenEnMemoria();
    expect(leerTarjeta(almacen, "token-a")).toBeNull();
    almacen.setItem("puntofiel.tarjeta", "{no es json");
    expect(leerTarjeta(almacen, "token-a")).toBeNull();
    almacen.setItem("puntofiel.tarjeta", JSON.stringify({ token: "token-a", tarjeta: { sellos: "muchos" } }));
    expect(leerTarjeta(almacen, "token-a")).toBeNull();
  });

  it("con el almacenamiento bloqueado no se rompe: simplemente no recuerda", () => {
    const almacen = new AlmacenBloqueado();
    expect(() => guardarTarjeta(almacen, "token-a", TARJETA)).not.toThrow();
    expect(leerTarjeta(almacen, "token-a")).toBeNull();
  });
});

describe("aplicarSello", () => {
  const sello: RespuestaSello = { tarjetaId: "t-1", cantidadSumada: 2, sellos: 4, estado: "activa" };
  const ahora = new Date("2026-11-22T15:30:00.000Z");

  it("actualiza los sellos y el estado con lo que respondió el servidor y agrega el movimiento al historial", () => {
    const nueva = aplicarSello(TARJETA, sello, ahora);
    expect(nueva.sellos).toBe(4);
    expect(nueva.estado).toBe("activa");
    expect(nueva.historial).toHaveLength(2);
    expect(nueva.historial[1]).toMatchObject({ cantidad: 2, fecha: "2026-11-22T15:30:00.000Z" });
  });

  it("si el sello completa la tarjeta, el estado pasa al que dice el servidor", () => {
    const nueva = aplicarSello(TARJETA, { ...sello, sellos: 10, estado: "premio_disponible" }, ahora);
    expect(nueva.estado).toBe("premio_disponible");
  });

  it("no modifica la tarjeta original", () => {
    aplicarSello(TARJETA, sello, ahora);
    expect(TARJETA.sellos).toBe(2);
    expect(TARJETA.historial).toHaveLength(1);
  });
});
