import { describe, expect, it } from "vitest";
import { type Almacen, normalizarToken, olvidarToken, resolverToken, tokenDeHash } from "../src/compartido/token";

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

/** Como el modo privado de Safari: toda operación lanza. */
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

describe("tokenDeHash", () => {
  it.each([
    ["#t=abc123", "abc123"],
    ["#t=a%20b%26c", "a b&c"],
    ["#otra=1&t=xyz", "xyz"],
  ])("lee %s", (hash, esperado) => {
    expect(tokenDeHash(hash)).toBe(esperado);
  });

  it.each(["", "#", "#t=", "#otra=1", "t=abc"])("devuelve null para %j", (hash) => {
    expect(tokenDeHash(hash)).toBeNull();
  });
});

describe("resolverToken", () => {
  it("usa el token del enlace y lo guarda para la próxima vez", () => {
    const almacen = new AlmacenEnMemoria();
    expect(resolverToken("#t=nuevo", almacen)).toBe("nuevo");
    expect(resolverToken("", almacen)).toBe("nuevo");
  });

  it("el enlace manda sobre lo guardado", () => {
    const almacen = new AlmacenEnMemoria();
    resolverToken("#t=viejo", almacen);
    expect(resolverToken("#t=otro", almacen)).toBe("otro");
    expect(resolverToken("", almacen)).toBe("otro");
  });

  it("sin enlace ni token guardado devuelve null", () => {
    expect(resolverToken("", new AlmacenEnMemoria())).toBeNull();
  });

  it("si el almacenamiento está bloqueado, igual usa el token del enlace y no se rompe", () => {
    expect(resolverToken("#t=abc", new AlmacenBloqueado())).toBe("abc");
    expect(resolverToken("", new AlmacenBloqueado())).toBeNull();
  });

  it("olvidarToken borra lo guardado (y no falla si está bloqueado)", () => {
    const almacen = new AlmacenEnMemoria();
    resolverToken("#t=abc", almacen);
    olvidarToken(almacen);
    expect(resolverToken("", almacen)).toBeNull();
    expect(() => olvidarToken(new AlmacenBloqueado())).not.toThrow();
  });
});

describe("normalizarToken (lo que el cajero escanea o pega)", () => {
  it("acepta el token tal cual, quitando espacios", () => {
    expect(normalizarToken("  abc_DEF-123  ")).toBe("abc_DEF-123");
  });

  it("acepta el enlace completo de la tarjeta", () => {
    expect(normalizarToken("https://puntofiel.pages.dev/#t=abc123")).toBe("abc123");
  });

  it.each(["", "   "])("devuelve null para %j", (texto) => {
    expect(normalizarToken(texto)).toBeNull();
  });
});
