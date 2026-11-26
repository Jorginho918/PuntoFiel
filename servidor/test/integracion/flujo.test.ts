import { describe, expect, it } from "vitest";
import { PublicadorEnMemoria } from "../../src/adaptadores/notificaciones/PublicadorEnMemoria";
import { MemoriaConsultaResumen } from "../../src/adaptadores/persistencia/MemoriaConsultaResumen";
import { MemoriaRepositorioCanjes } from "../../src/adaptadores/persistencia/MemoriaRepositorioCanjes";
import { MemoriaRepositorioClientes } from "../../src/adaptadores/persistencia/MemoriaRepositorioClientes";
import { MemoriaRepositorioMovimientos } from "../../src/adaptadores/persistencia/MemoriaRepositorioMovimientos";
import { MemoriaRepositorioTarjetas } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetas";
import { MemoriaRepositorioTarjetasDigitales } from "../../src/adaptadores/persistencia/MemoriaRepositorioTarjetasDigitales";
import { RelojFijo } from "../../src/adaptadores/reloj/RelojFijo";
import { FabricaGoogleWallet } from "../../src/adaptadores/tarjetas/FabricaGoogleWallet";
import { FabricaPWA } from "../../src/adaptadores/tarjetas/FabricaPWA";
import { GoogleWalletAdapter } from "../../src/adaptadores/tarjetas/GoogleWalletAdapter";
import { ActualizadorTarjetaDigital } from "../../src/aplicacion/ActualizadorTarjetaDigital";
import { CanjearPremio } from "../../src/aplicacion/CanjearPremio";
import { ConsultarResumenPanel } from "../../src/aplicacion/ConsultarResumenPanel";
import { InscribirCliente } from "../../src/aplicacion/InscribirCliente";
import { SellarTarjeta } from "../../src/aplicacion/SellarTarjeta";
import { SelectorDeFabrica } from "../../src/aplicacion/SelectorDeFabrica";
import { DobleSello } from "../../src/dominio/DobleSello";
import { EstadoActiva } from "../../src/dominio/EstadoActiva";
import { PremioCanjeado, SelloAgregado, TarjetaBloqueada } from "../../src/dominio/eventos";
import { PoliticaAntitrampa } from "../../src/dominio/PoliticaAntitrampa";
import { ProductoGratis } from "../../src/dominio/ProductoGratis";
import { SelectorDeRegla } from "../../src/dominio/SelectorDeRegla";
import { SelloCumpleanos } from "../../src/dominio/SelloCumpleanos";
import { SelloNormal } from "../../src/dominio/SelloNormal";
import { Tarjeta } from "../../src/dominio/Tarjeta";
import type { ObservadorDeEventos } from "../../src/puertos/salida/ObservadorDeEventos";
import { ANDROID, IPHONE } from "../adaptadores/dispositivos";
import { ClienteGoogleWalletFalso } from "../adaptadores/google-falso";
import { GeneradorSecuencial, LectorFalso, RegistroErroresEspia } from "../aplicacion/dobles";

const MIERCOLES_10AM = new Date("2026-11-25T15:00:00Z");

/** Segundo observador del mismo evento: demuestra que se pueden sumar sin tocar a SellarTarjeta. */
class Auditor implements ObservadorDeEventos<SelloAgregado> {
  readonly recibidos: SelloAgregado[] = [];

  async manejar(evento: SelloAgregado): Promise<void> {
    this.recibidos.push(evento);
  }
}

/** Arma el sistema igual que lo hará main.ts, pero con todo en memoria. */
function montar() {
  const tarjetas = new MemoriaRepositorioTarjetas();
  const clientes = new MemoriaRepositorioClientes();
  const movimientos = new MemoriaRepositorioMovimientos();
  const canjes = new MemoriaRepositorioCanjes();
  const digitales = new MemoriaRepositorioTarjetasDigitales();
  const reloj = new RelojFijo(MIERCOLES_10AM);
  const generador = new GeneradorSecuencial();
  const registro = new RegistroErroresEspia();
  const google = new ClienteGoogleWalletFalso();

  const fabricas = new SelectorDeFabrica(
    [new FabricaGoogleWallet(new GoogleWalletAdapter(google, "3388", "3388.puntofiel"))],
    new FabricaPWA("https://puntofiel.test"),
  );

  const publicador = new PublicadorEnMemoria(registro);
  const actualizador = new ActualizadorTarjetaDigital({ tarjetas, digitales, fabricas });
  const auditor = new Auditor();
  publicador.suscribir(SelloAgregado, auditor);
  publicador.suscribir(SelloAgregado, actualizador);
  publicador.suscribir(PremioCanjeado, actualizador);
  publicador.suscribir(TarjetaBloqueada, actualizador);

  const inscribir = new InscribirCliente({ clientes, tarjetas, digitales, fabricas, reloj, generador });
  const sellar = new SellarTarjeta({
    lector: new LectorFalso(["QR-OK"]),
    tarjetas,
    clientes,
    movimientos,
    selector: new SelectorDeRegla(new SelloNormal(), [new DobleSello(2), new SelloCumpleanos()]),
    politica: new PoliticaAntitrampa({ minutosEntreSellos: 10, maxSellosPorDia: 3, horaApertura: 8, horaCierre: 20 }),
    reloj,
    publicador,
    generador,
    registro,
  });
  const canjear = new CanjearPremio({
    tarjetas,
    canjes,
    recompensa: new ProductoGratis("Café"),
    reloj,
    publicador,
    generador,
  });

  const resumen = new ConsultarResumenPanel({
    resumen: new MemoriaConsultaResumen({ clientes, tarjetas, movimientos, canjes }),
    reloj,
  });

  return { tarjetas, auditor, resumen, google, registro, reloj, inscribir, sellar, canjear };
}

const datos = { nombre: "Ana", telefono: "300", autorizaDatos: true };

/** Los observadores corren aparte (SellarTarjeta no hace esperar al cliente): se les da un turno para terminar. */
const esperarObservadores = () => new Promise<void>((resolver) => setTimeout(resolver, 0));

describe("Flujo completo en memoria (Observer + Factory + Adapter)", () => {
  it("un cliente Android sella: Google se actualiza y un segundo observador recibe el mismo evento, sin que SellarTarjeta los conozca", async () => {
    const m = montar();
    const { token } = await m.inscribir.ejecutar({ ...datos, dispositivo: ANDROID });

    await m.sellar.ejecutar({ token, codigo: "QR-OK" });
    await esperarObservadores();

    expect(m.google.actualizaciones).toHaveLength(1);
    expect(m.google.actualizaciones[0]?.cambios.loyaltyPoints?.balance.int).toBe(1);
    expect(m.auditor.recibidos).toHaveLength(1);
    expect(m.registro.errores).toEqual([]);
  });

  it("un cliente con iPhone (PWA) sella: no se llama a Google, pero el panel ya lo cuenta (se lee de los datos, no de un observador)", async () => {
    const m = montar();
    const { token } = await m.inscribir.ejecutar({ ...datos, dispositivo: IPHONE });

    await m.sellar.ejecutar({ token, codigo: "QR-OK" });

    expect(m.google.actualizaciones).toHaveLength(0);
    expect((await m.resumen.ejecutar()).hoy.sellos).toBe(1);
  });

  it("completar el premio y canjearlo se refleja en Google y en el panel", async () => {
    const m = montar();
    const { tarjetaId, clienteId, token } = await m.inscribir.ejecutar({ ...datos, dispositivo: ANDROID });
    await m.tarjetas.guardar(new Tarjeta(tarjetaId, clienteId, token, 9, new EstadoActiva()));

    const sello = await m.sellar.ejecutar({ token, codigo: "QR-OK" });
    expect(sello.estado).toBe("premio_disponible");
    await esperarObservadores();

    const canje = await m.canjear.ejecutar({ token });
    expect(canje).toMatchObject({ recompensa: "Café gratis", sellosRestantes: 0, estado: "activa" });

    const ultimo = m.google.actualizaciones.at(-1)?.cambios;
    expect(ultimo?.loyaltyPoints?.balance.int).toBe(0);
    expect(ultimo?.textModulesData?.[0]?.body).toBe("activa");
    expect((await m.resumen.ejecutar()).hoy.canjes).toBe(1);
  });

  it("si Google falla, el sello igual se guarda y el error queda registrado", async () => {
    const m = montar();
    const { tarjetaId, token } = await m.inscribir.ejecutar({ ...datos, dispositivo: ANDROID });
    m.google.caido = true;

    const r = await m.sellar.ejecutar({ token, codigo: "QR-OK" });
    await esperarObservadores();

    expect(r.sellos).toBe(1);
    expect((await m.tarjetas.buscarPorId(tarjetaId))?.sellos).toBe(1);
    expect((await m.resumen.ejecutar()).hoy.sellos).toBe(1);
    expect(m.registro.errores).toHaveLength(1);
    expect(m.registro.errores[0]?.origen).toBe("SelloAgregado -> ActualizadorTarjetaDigital");
  });
});
