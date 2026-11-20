import type { SupabaseClient } from "@supabase/supabase-js";
import { ConflictoDeConcurrenciaError } from "../../../dominio/errores";
import { Tarjeta } from "../../../dominio/Tarjeta";
import type { RepositorioTarjetas } from "../../../puertos/salida/RepositorioTarjetas";
import { reconstruirEstado } from "./catalogoDeEstados";
import { comprobar } from "./comprobar";

interface FilaTarjeta {
  id: string;
  cliente_id: string;
  token: string;
  sellos: number;
  estado: string;
  estado_previo: string | null;
  version: number;
}

/** Guarda con bloqueo optimista: la columna `version` detecta modificaciones simultáneas. */
export class SupabaseRepositorioTarjetas implements RepositorioTarjetas {
  /** Versión con la que cada instancia entregada fue leída o guardada. */
  private readonly versionesVistas = new WeakMap<Tarjeta, number>();

  constructor(private readonly db: SupabaseClient) {}

  async guardar(tarjeta: Tarjeta): Promise<void> {
    const vista = this.versionesVistas.get(tarjeta);
    const fila = {
      id: tarjeta.id,
      cliente_id: tarjeta.clienteId,
      token: tarjeta.token,
      sellos: tarjeta.sellos,
      estado: tarjeta.estado.nombre,
      estado_previo: tarjeta.estado.nombreAnterior,
    };

    if (vista === undefined) {
      // No vino de este repositorio: alta (o sobrescritura al sembrar datos).
      const { error } = await this.db.from("tarjetas").upsert({ ...fila, version: 0 }, { onConflict: "id" });
      comprobar(error, "guardar tarjeta nueva");
      this.versionesVistas.set(tarjeta, 0);
      return;
    }

    // Solo actualiza si nadie la cambió desde que se leyó.
    const { data, error } = await this.db
      .from("tarjetas")
      .update({ ...fila, version: vista + 1 })
      .eq("id", tarjeta.id)
      .eq("version", vista)
      .select("id");
    comprobar(error, "actualizar tarjeta");
    if (data === null || data.length === 0) throw new ConflictoDeConcurrenciaError();
    this.versionesVistas.set(tarjeta, vista + 1);
  }

  async buscarPorId(id: string): Promise<Tarjeta | null> {
    const { data, error } = await this.db.from("tarjetas").select("*").eq("id", id).maybeSingle<FilaTarjeta>();
    comprobar(error, "buscar tarjeta por id");
    return this.aDominio(data);
  }

  async buscarPorToken(token: string): Promise<Tarjeta | null> {
    const { data, error } = await this.db.from("tarjetas").select("*").eq("token", token).maybeSingle<FilaTarjeta>();
    comprobar(error, "buscar tarjeta por token");
    return this.aDominio(data);
  }

  private aDominio(fila: FilaTarjeta | null): Tarjeta | null {
    if (fila === null) return null;
    const tarjeta = new Tarjeta(
      fila.id,
      fila.cliente_id,
      fila.token,
      fila.sellos,
      reconstruirEstado(fila.estado, fila.estado_previo),
    );
    this.versionesVistas.set(tarjeta, fila.version);
    return tarjeta;
  }
}
