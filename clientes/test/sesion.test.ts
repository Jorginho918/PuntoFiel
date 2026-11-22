import { describe, expect, it } from "vitest";
import { crearSesionDeClave } from "../src/compartido/sesionClave";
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

describe("crearSesionDeClave", () => {
  it("guarda, lee y olvida la clave", () => {
    const almacen = new AlmacenEnMemoria();
    const sesion = crearSesionDeClave("claveCaja");
    expect(sesion.leer(almacen)).toBeNull();
    sesion.guardar(almacen, "mi-clave");
    expect(sesion.leer(almacen)).toBe("mi-clave");
    sesion.olvidar(almacen);
    expect(sesion.leer(almacen)).toBeNull();
  });

  it("la caja y el dueño guardan cada una en su propia casilla: una no pisa a la otra", () => {
    const almacen = new AlmacenEnMemoria();
    const caja = crearSesionDeClave("claveCaja");
    const dueno = crearSesionDeClave("claveDueno");
    caja.guardar(almacen, "clave-de-la-caja");
    dueno.guardar(almacen, "clave-del-dueno");
    expect(caja.leer(almacen)).toBe("clave-de-la-caja");
    expect(dueno.leer(almacen)).toBe("clave-del-dueno");
    dueno.olvidar(almacen);
    expect(caja.leer(almacen)).toBe("clave-de-la-caja");
  });

  it("sin almacenamiento (null) o con uno bloqueado no se rompe: simplemente no recuerda", () => {
    const sesion = crearSesionDeClave("claveCaja");
    for (const almacen of [null, new AlmacenBloqueado()]) {
      expect(() => sesion.guardar(almacen, "x")).not.toThrow();
      expect(sesion.leer(almacen)).toBeNull();
      expect(() => sesion.olvidar(almacen)).not.toThrow();
    }
  });
});
