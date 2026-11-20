import type { SupabaseClient } from "@supabase/supabase-js";
import { Cliente } from "../../../dominio/Cliente";
import type { RepositorioClientes } from "../../../puertos/salida/RepositorioClientes";
import { comprobar } from "./comprobar";

interface FilaCliente {
  id: string;
  nombre: string;
  telefono: string;
  fecha_autorizacion: string;
  fecha_nacimiento: string | null;
}

export class SupabaseRepositorioClientes implements RepositorioClientes {
  constructor(private readonly db: SupabaseClient) {}

  async guardar(cliente: Cliente): Promise<void> {
    const { error } = await this.db.from("clientes").upsert(
      {
        id: cliente.id,
        nombre: cliente.nombre,
        telefono: cliente.telefono,
        fecha_autorizacion: cliente.fechaAutorizacion.toISOString(),
        fecha_nacimiento: cliente.fechaNacimiento ?? null,
      },
      { onConflict: "id" },
    );
    comprobar(error, "guardar cliente");
  }

  async buscarPorId(id: string): Promise<Cliente | null> {
    const { data, error } = await this.db.from("clientes").select("*").eq("id", id).maybeSingle<FilaCliente>();
    comprobar(error, "buscar cliente");
    if (data === null) return null;
    return new Cliente(
      data.id,
      data.nombre,
      data.telefono,
      new Date(data.fecha_autorizacion),
      data.fecha_nacimiento ?? undefined,
    );
  }
}
