import { afterEach, describe, expect, it, vi } from "vitest";
import { GeneradorUuid } from "../../src/adaptadores/identificadores/GeneradorUuid";
import { RegistroConsola } from "../../src/adaptadores/notificaciones/RegistroConsola";
import { RelojSistema } from "../../src/adaptadores/reloj/RelojSistema";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("GeneradorUuid", () => {
  it("genera ids únicos con forma de UUID", () => {
    const g = new GeneradorUuid();
    const ids = new Set(Array.from({ length: 100 }, () => g.nuevoId()));
    expect(ids.size).toBe(100);
    expect([...ids][0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  });

  it("genera tokens únicos, largos y seguros para una URL", () => {
    const g = new GeneradorUuid();
    const tokens = new Set(Array.from({ length: 100 }, () => g.nuevoToken()));
    expect(tokens.size).toBe(100);
    for (const t of tokens) expect(t).toMatch(/^[A-Za-z0-9_-]{32}$/);
  });
});

describe("RegistroConsola", () => {
  it("escribe el origen y el error en la salida de errores", () => {
    const espia = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("falló");
    new RegistroConsola().registrar("http", error);
    expect(espia).toHaveBeenCalledWith("[http]", error);
  });
});

describe("RelojSistema", () => {
  it("devuelve la hora actual", () => {
    const antes = Date.now();
    const ahora = new RelojSistema().ahora().getTime();
    expect(ahora).toBeGreaterThanOrEqual(antes);
    expect(ahora).toBeLessThanOrEqual(Date.now());
  });
});
