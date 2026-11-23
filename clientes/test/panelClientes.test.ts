import { describe, expect, it } from "vitest";
import type { RespuestaClientes } from "../src/compartido/api";
import { avisoDeClientes, filasDeClientes } from "../src/panel/clientes";

const fila = {
  clienteId: "c1",
  nombre: "Ana Gómez",
  telefono: "3001112222",
  sellos: 4,
  estado: "activa",
  ultimaVisita: "2026-11-25T15:00:00.000Z",
  inscritoEn: "2026-11-01T15:00:00.000Z",
};

describe("filasDeClientes", () => {
  it("deja cada cliente listo para dibujar: sellos con su palabra, estado en español y última visita legible", () => {
    const [f] = filasDeClientes({ clientes: [fila], hayMas: false });
    expect(f).toMatchObject({ id: "c1", nombre: "Ana Gómez", telefono: "3001112222", sellos: "4 sellos", estado: "Activa", estadoClave: "activa" });
    expect(f?.ultimaVisita).toContain("25");
  });

  it("usa el singular con 1 sello", () => {
    const [f] = filasDeClientes({ clientes: [{ ...fila, sellos: 1 }], hayMas: false });
    expect(f?.sellos).toBe("1 sello");
  });

  it("si nunca ha sellado dice «Aún no ha sellado»", () => {
    const [f] = filasDeClientes({ clientes: [{ ...fila, ultimaVisita: null }], hayMas: false });
    expect(f?.ultimaVisita).toBe("Aún no ha sellado");
  });

  it("traduce los tres estados de la tarjeta y el de un cliente sin tarjeta", () => {
    const estados = ["activa", "premio_disponible", "bloqueada", "sin_tarjeta"].map((estado) => ({ ...fila, estado }));
    expect(filasDeClientes({ clientes: estados, hayMas: false }).map((f) => f.estado)).toEqual([
      "Activa",
      "¡Premio disponible!",
      "Bloqueada",
      "Sin tarjeta",
    ]);
  });
});

describe("avisoDeClientes", () => {
  const lista = (clientes: RespuestaClientes["clientes"], hayMas = false): RespuestaClientes => ({ clientes, hayMas });

  it("sin clientes y sin búsqueda invita a esperar a los primeros", () => {
    expect(avisoDeClientes(lista([]), "")).toBe("Todavía no hay clientes.");
  });

  it("sin resultados para lo buscado lo dice con el texto buscado", () => {
    expect(avisoDeClientes(lista([]), "xyz")).toBe("No encontramos a nadie con «xyz».");
  });

  it("si hay más de los que caben, pide afinar la búsqueda", () => {
    expect(avisoDeClientes(lista([fila], true), "")).toBe("Se muestran los 50 más recientes. Usa el buscador para encontrar a uno.");
  });

  it("con una lista completa no avisa nada", () => {
    expect(avisoDeClientes(lista([fila]), "")).toBe("");
  });
});
