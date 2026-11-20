import { describe, expect, it } from "vitest";
import { revisarImports } from "./revisor";

const RAIZ = "/proyecto/servidor/src";

describe("revisarImports (el revisor de límites detecta violaciones)", () => {
  it("acepta un import relativo dentro de la misma capa", () => {
    const codigo = `import { Tarjeta } from "./Tarjeta";`;
    const v = revisarImports(`${RAIZ}/dominio/Algo.ts`, codigo, RAIZ, ["dominio"]);
    expect(v).toEqual([]);
  });

  it("rechaza una librería externa (express)", () => {
    const codigo = `import express from "express";`;
    const v = revisarImports(`${RAIZ}/dominio/Algo.ts`, codigo, RAIZ, ["dominio"]);
    expect(v).toHaveLength(1);
    expect(v[0]).toContain("express");
  });

  it("rechaza un import que sale hacia adaptadores", () => {
    const codigo = `import { Repo } from "../adaptadores/persistencia/Repo";`;
    const v = revisarImports(`${RAIZ}/dominio/Algo.ts`, codigo, RAIZ, ["dominio"]);
    expect(v).toHaveLength(1);
    expect(v[0]).toContain("adaptadores");
  });

  it("rechaza imports dinámicos, re-exports y require", () => {
    const codigo = [
      `const x = await import("@supabase/supabase-js");`,
      `export { Y } from "../aplicacion/Y";`,
      `const z = require("pg");`,
    ].join("\n");
    const v = revisarImports(`${RAIZ}/dominio/Algo.ts`, codigo, RAIZ, ["dominio"]);
    expect(v).toHaveLength(3);
  });

  it("permite librerías externas solo si se indica (adaptadores)", () => {
    const codigo = `import express from "express";`;
    const archivo = `${RAIZ}/adaptadores/http/App.ts`;
    const permitidas = ["dominio", "puertos", "adaptadores"];
    expect(revisarImports(archivo, codigo, RAIZ, permitidas, true)).toEqual([]);
    expect(revisarImports(archivo, codigo, RAIZ, permitidas)).toHaveLength(1);
  });

  it("rechaza que un adaptador importe aplicacion", () => {
    const codigo = `import { SellarTarjeta } from "../../aplicacion/SellarTarjeta";`;
    const v = revisarImports(`${RAIZ}/adaptadores/http/Ruta.ts`, codigo, RAIZ, ["dominio", "puertos", "adaptadores"], true);
    expect(v).toHaveLength(1);
    expect(v[0]).toContain("aplicacion");
  });

  it("acepta que aplicacion importe dominio y puertos", () => {
    const codigo = [
      `import { Tarjeta } from "../dominio/Tarjeta";`,
      `import type { RepositorioTarjetas } from "../puertos/salida/RepositorioTarjetas";`,
    ].join("\n");
    const v = revisarImports(`${RAIZ}/aplicacion/Sellar.ts`, codigo, RAIZ, [
      "dominio",
      "puertos",
      "aplicacion",
    ]);
    expect(v).toEqual([]);
  });
});
