// ============================================================================
// VERSIÓN "ANTES" — MALA A PROPÓSITO. NO REFACTORIZAR NI "ARREGLAR".
//
// Sirve para el antes/después de la rúbrica: una sola clase que recibe la
// petición, decide con `switch` por promoción y con `if` por estado y por
// dispositivo, habla directo con la base de datos y con Google, y envía las
// notificaciones al final. Cada marca "VIOLA" se explica en
// docs/01-antes-despues.md, junto con la clase de la versión hexagonal a la
// que se movió ese bloque.
//
// Se usa un "supabase" falso dentro del archivo solo para que compile.
// Esta carpeta no forma parte del servidor y no tiene pruebas.
// ============================================================================

type Promocion = "normal" | "doble" | "cumpleanos";
type EstadoTarjeta = "activa" | "premio" | "bloqueada";
type Dispositivo = "android" | "iphone";

interface Fila {
  [campo: string]: unknown;
}

// Cliente falso de Supabase.
const supabase = {
  from(_tabla: string) {
    return {
      async select(_filtro: Fila): Promise<Fila | null> {
        return null;
      },
      async update(_filtro: Fila, _cambios: Fila): Promise<void> {},
      async insert(_fila: Fila): Promise<void> {},
    };
  },
};

async function llamarGoogleWallet(_tarjetaId: string, _sellos: number): Promise<void> {}
async function enviarPush(_tarjetaId: string, _mensaje: string): Promise<void> {}

export class SistemaPuntos {
  async procesarSello(p: {
    tarjetaId: string;
    codigo: string;
    promocion: Promocion;
    dispositivo: Dispositivo;
    esCumpleanos: boolean;
    ahora: Date;
  }): Promise<void> {
    // VIOLA SRP y DIP: valida el QR aquí mismo, sin puerto ni adaptador.
    if (p.codigo.length === 0 || !p.codigo.startsWith("QR-")) {
      throw new Error("Código inválido");
    }

    // VIOLA DIP: el negocio depende directamente de Supabase.
    const tarjeta = (await supabase.from("tarjetas").select({ id: p.tarjetaId })) as {
      sellos: number;
      estado: EstadoTarjeta;
    } | null;
    if (tarjeta === null) throw new Error("No existe la tarjeta");

    // VIOLA OCP y SRP: decide por estado con if (el State no existe).
    if (tarjeta.estado === "bloqueada") {
      throw new Error("Tarjeta bloqueada");
    }

    // VIOLA SRP: reglas antitrampa mezcladas con todo lo demás.
    const hora = p.ahora.getHours();
    if (hora < 8 || hora >= 20) {
      throw new Error("Fuera de horario");
    }

    // VIOLA OCP: cada promoción nueva obliga a modificar este switch.
    let cantidad = 1;
    switch (p.promocion) {
      case "normal":
        cantidad = 1;
        break;
      case "doble":
        if (p.ahora.getDay() === 2) cantidad = 2;
        break;
      case "cumpleanos":
        if (p.esCumpleanos) cantidad = 3;
        break;
    }

    const sellos = tarjeta.sellos + cantidad;
    let estado: EstadoTarjeta = tarjeta.estado;
    // VIOLA OCP y SRP: la transición de estado vive aquí, no en el estado.
    if (sellos >= 10 && estado === "activa") {
      estado = "premio";
    }

    await supabase.from("tarjetas").update({ id: p.tarjetaId }, { sellos, estado });
    await supabase.from("movimientos").insert({ tarjetaId: p.tarjetaId, cantidad, fecha: p.ahora });

    // VIOLA SRP, OCP y DIP: las notificaciones y el dispositivo se deciden al
    // final del método, llamando directo a Google y al push.
    if (p.dispositivo === "android") {
      await llamarGoogleWallet(p.tarjetaId, sellos);
    } else {
      await enviarPush(p.tarjetaId, `Vas ${sellos}/10`);
    }
  }

  async canjear(tarjetaId: string): Promise<string> {
    const tarjeta = (await supabase.from("tarjetas").select({ id: tarjetaId })) as {
      sellos: number;
      estado: EstadoTarjeta;
    } | null;
    if (tarjeta === null) throw new Error("No existe la tarjeta");

    // VIOLA OCP y SRP: otra vez el estado decidido con if / else if.
    if (tarjeta.estado === "bloqueada") {
      throw new Error("Tarjeta bloqueada");
    } else if (tarjeta.estado === "activa") {
      throw new Error("No hay premio disponible");
    }

    const sellos = tarjeta.sellos - 10;
    const estado: EstadoTarjeta = sellos >= 10 ? "premio" : "activa";
    await supabase.from("tarjetas").update({ id: tarjetaId }, { sellos, estado });

    // VIOLA OCP y LSP: la recompensa está escrita a mano; otra recompensa
    // (descuento, por ejemplo) obligaría a tocar este método.
    return "Café gratis";
  }
}
