import { describe, expect, it } from "vitest";
import { QRDinamicoFirmado } from "../../src/adaptadores/lectores/QRDinamicoFirmado";
import { MemoriaRepositorioCodigosUsados } from "../../src/adaptadores/persistencia/MemoriaRepositorioCodigosUsados";
import { RelojFijo } from "../../src/adaptadores/reloj/RelojFijo";
import { GenerarCodigoCaja } from "../../src/aplicacion/GenerarCodigoCaja";
import { CodigoInvalidoError } from "../../src/dominio/errores";
import { GeneradorSecuencial } from "../aplicacion/dobles";

const SECRETO = "secreto-de-prueba-de-al-menos-32-caracteres";
const T0 = new Date("2026-11-25T15:00:00Z");

function armar(secreto = SECRETO) {
  const reloj = new RelojFijo(T0);
  const usados = new MemoriaRepositorioCodigosUsados(reloj);
  const qr = new QRDinamicoFirmado({ secreto, reloj, usados, generador: new GeneradorSecuencial() });
  return { qr, reloj, usados };
}

describe("QRDinamicoFirmado: generar", () => {
  it("genera un código que vence a los 30 segundos", async () => {
    const { qr } = armar();
    const c = await qr.generar();
    expect(c.codigo.startsWith("v1.")).toBe(true);
    expect(c.venceEn).toEqual(new Date(T0.getTime() + 30_000));
  });

  it("cada código lleva un número único distinto", async () => {
    const { qr } = armar();
    expect((await qr.generar()).codigo).not.toBe((await qr.generar()).codigo);
  });

  it("rechaza un secreto demasiado corto", () => {
    expect(() => armar("corto")).toThrow(/secreto/i);
  });
});

describe("QRDinamicoFirmado: verificar", () => {
  it("acepta un código válido y devuelve su identificador, origen y vencimiento", async () => {
    const { qr } = armar();
    const { codigo, venceEn } = await qr.generar();
    expect(await qr.verificar(codigo)).toEqual({ origen: "qr_dinamico", identificador: "id-1", venceEn });
  });

  it("verificar no gasta el código: se puede verificar varias veces", async () => {
    const { qr } = armar();
    const { codigo } = await qr.generar();
    await qr.verificar(codigo);
    await expect(qr.verificar(codigo)).resolves.toBeDefined();
  });

  it("sigue válido a los 29 segundos y vence a los 30", async () => {
    const { qr, reloj } = armar();
    const { codigo } = await qr.generar();
    reloj.avanzarMinutos(29 / 60);
    await expect(qr.verificar(codigo)).resolves.toBeDefined();
    reloj.avanzarMinutos(1 / 60);
    await expect(qr.verificar(codigo)).rejects.toThrow(CodigoInvalidoError);
  });

  it("rechaza un código con la firma alterada", async () => {
    const { qr } = armar();
    const { codigo } = await qr.generar();
    const alterado = codigo.slice(0, -2) + (codigo.endsWith("AA") ? "BB" : "AA");
    await expect(qr.verificar(alterado)).rejects.toThrow(CodigoInvalidoError);
  });

  it("rechaza un código al que se le alargó el vencimiento", async () => {
    const { qr } = armar();
    const [v, nonce, exp, firma] = (await qr.generar()).codigo.split(".");
    const extendido = [v, nonce, String(Number(exp) + 3_600_000), firma].join(".");
    await expect(qr.verificar(extendido)).rejects.toThrow(CodigoInvalidoError);
  });

  it("rechaza un código firmado con otro secreto", async () => {
    const { codigo } = await armar("otro-secreto-distinto-de-al-menos-32-caracteres").qr.generar();
    await expect(armar().qr.verificar(codigo)).rejects.toThrow(CodigoInvalidoError);
  });

  it.each(["", "abc", "v2.a.1.b", "v1.a.1", "v1.a.noesnumero.firma", "v1..1.x", "v1.a.1.b.c"])(
    "rechaza el texto basura %j",
    async (basura) => {
      await expect(armar().qr.verificar(basura)).rejects.toThrow(CodigoInvalidoError);
    },
  );
});

describe("QRDinamicoFirmado: consumir (uso único)", () => {
  it("el primer uso funciona y el segundo falla", async () => {
    const { qr } = armar();
    const lectura = await qr.verificar((await qr.generar()).codigo);
    await expect(qr.consumir(lectura)).resolves.toBeUndefined();
    await expect(qr.consumir(lectura)).rejects.toThrow(CodigoInvalidoError);
  });

  it("dos códigos distintos se consumen por separado", async () => {
    const { qr } = armar();
    const a = await qr.verificar((await qr.generar()).codigo);
    const b = await qr.verificar((await qr.generar()).codigo);
    await qr.consumir(a);
    await expect(qr.consumir(b)).resolves.toBeUndefined();
  });
});

describe("MemoriaRepositorioCodigosUsados", () => {
  it("marcarUsado devuelve true la primera vez y false las siguientes", async () => {
    const repo = new MemoriaRepositorioCodigosUsados(new RelojFijo(T0));
    expect(await repo.marcarUsado("a", T0)).toBe(true);
    expect(await repo.marcarUsado("a", T0)).toBe(false);
    expect(await repo.marcarUsado("b", T0)).toBe(true);
  });
});

describe("GenerarCodigoCaja (caso de uso)", () => {
  it("devuelve el código que genera el puerto", async () => {
    const { qr } = armar();
    const caso = new GenerarCodigoCaja({ generador: qr });
    const r = await caso.ejecutar();
    expect(r.codigo.startsWith("v1.")).toBe(true);
    expect(r.venceEn).toEqual(new Date(T0.getTime() + 30_000));
  });
});
