import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { revisarImports } from "./revisor";

const RAIZ = join(import.meta.dirname, "..", "..", "src");

function archivosTs(carpeta: string): string[] {
  return readdirSync(carpeta, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && e.name.endsWith(".ts"))
    .map((e) => join(e.parentPath, e.name));
}

function violacionesDe(capa: string, permitidas: string[], permitirExternas = false): string[] {
  return archivosTs(join(RAIZ, capa)).flatMap((archivo) =>
    revisarImports(archivo, readFileSync(archivo, "utf8"), RAIZ, permitidas, permitirExternas),
  );
}

describe("límites de la arquitectura hexagonal", () => {
  it("dominio/ no importa nada de afuera (solo dominio/)", () => {
    expect(violacionesDe("dominio", ["dominio"])).toEqual([]);
  });

  it("aplicacion/ solo conoce dominio y puertos", () => {
    expect(violacionesDe("aplicacion", ["dominio", "puertos", "aplicacion"])).toEqual([]);
  });

  it("puertos/ solo conoce dominio y puertos", () => {
    expect(violacionesDe("puertos", ["dominio", "puertos"])).toEqual([]);
  });

  it("adaptadores/ implementan puertos: conocen dominio y puertos, nunca aplicacion/", () => {
    expect(violacionesDe("adaptadores", ["dominio", "puertos", "adaptadores"], true)).toEqual([]);
  });
});
