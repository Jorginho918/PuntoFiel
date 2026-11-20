import { createClient } from "@supabase/supabase-js";
import { describe, it } from "vitest";
import { crearRepositoriosSupabase } from "../../src/adaptadores/persistencia/supabase/crearRepositoriosSupabase";
import { contratoRepositorios } from "./repositorios.contrato";

const url = process.env.SUPABASE_URL;
const clave = process.env.SUPABASE_SERVICE_KEY;

/**
 * Corre contra una base REAL: úsala con un proyecto de pruebas (las pruebas
 * dejan filas). Sin SUPABASE_URL y SUPABASE_SERVICE_KEY se omite.
 * Ejecutar con: npm run test:supabase
 */
if (url === undefined || clave === undefined) {
  describe.skip("contrato de repositorios: supabase (falta SUPABASE_URL o SUPABASE_SERVICE_KEY)", () => {
    it("omitido", () => {});
  });
} else {
  contratoRepositorios("supabase", async () => {
    const cliente = createClient(url, clave, { auth: { persistSession: false } });
    return crearRepositoriosSupabase(cliente);
  });
}
