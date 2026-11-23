// Prueba de humo contra una API ya levantada (local o en Render). No imprime claves ni tokens.
//
// Uso (desde servidor/):
//   BASE=https://puntofiel-api.onrender.com ORIGEN=https://puntofiel.pages.dev npm run humo
//   (solo comprobaciones públicas: no necesita ninguna clave)
//
//   BASE=... ORIGEN=... CLAVE_CAJA=... npm run humo
//   (además recorre el flujo completo; CREA un cliente "Prueba de humo" en esa base de datos)
//
// Limpieza en Supabase (SQL Editor):  delete from clientes where nombre = 'Prueba de humo';

const BASE = (process.env.BASE ?? "http://127.0.0.1:3000").replace(/\/+$/, "");
const ORIGEN = process.env.ORIGEN;
const CLAVE_CAJA = process.env.CLAVE_CAJA;

async function pedir(metodo, ruta, { cuerpo, encabezados = {} } = {}) {
  const r = await fetch(BASE + ruta, {
    method: metodo,
    headers: { ...(cuerpo ? { "content-type": "application/json" } : {}), ...encabezados },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const texto = await r.text();
  let json = null;
  try {
    json = JSON.parse(texto);
  } catch {
    // La respuesta no era JSON.
  }
  return { estado: r.status, json, texto, cabeceras: r.headers };
}

/** Render gratis se duerme: la primera respuesta puede tardar de 30 a 60 s. */
async function esperarServidor() {
  const limite = Date.now() + 90_000;
  let avisado = false;
  while (Date.now() < limite) {
    try {
      if ((await pedir("GET", "/salud")).estado === 200) return;
    } catch {
      // Todavía no responde.
    }
    if (!avisado) {
      console.log("Esperando a que el servidor despierte (puede tardar hasta 60 s en el plan gratis)…");
      avisado = true;
    }
    await new Promise((r) => setTimeout(r, 3_000));
  }
  throw new Error(`El servidor ${BASE} no respondió en 90 s`);
}

const resultados = [];
const comprobar = (nombre, esperado, real) =>
  resultados.push({ nombre, ok: JSON.stringify(esperado) === JSON.stringify(real), esperado, real });

console.log(`Probando ${BASE}\n`);
await esperarServidor();

// --- Comprobaciones públicas (no necesitan claves) ---
const salud = await pedir("GET", "/salud");
comprobar("GET /salud responde ok", [200, "ok"], [salud.estado, salud.json?.estado]);
comprobar("GET /caja/qr sin clave se rechaza", 401, (await pedir("GET", "/caja/qr")).estado);
comprobar("GET /panel/resumen sin clave se rechaza", 401, (await pedir("GET", "/panel/resumen")).estado);
comprobar("POST /canjes sin clave se rechaza", 401, (await pedir("POST", "/canjes", { cuerpo: { token: "x" } })).estado);
comprobar("una ruta inexistente da 404", 404, (await pedir("GET", "/no-existe")).estado);
comprobar("POST /clientes con cuerpo vacío da 400", 400, (await pedir("POST", "/clientes", { cuerpo: {} })).estado);

const falso = "TOKEN-DE-PRUEBA-QUE-NO-EXISTE";
const noExiste = await pedir("GET", `/tarjetas/${falso}`);
comprobar("un token inexistente da 404 y no se repite en la respuesta", [404, false], [noExiste.estado, noExiste.texto.includes(falso)]);
comprobar("no anuncia el framework (sin X-Powered-By)", null, salud.cabeceras.get("x-powered-by"));

if (ORIGEN) {
  const permitido = await pedir("OPTIONS", "/sellos", { encabezados: { origin: ORIGEN, "access-control-request-method": "POST" } });
  comprobar("CORS: el origen configurado recibe permiso", [204, ORIGEN], [permitido.estado, permitido.cabeceras.get("access-control-allow-origin")]);
  const ajeno = await pedir("OPTIONS", "/sellos", { encabezados: { origin: "https://malicioso.example", "access-control-request-method": "POST" } });
  comprobar("CORS: un origen ajeno NO recibe permiso", null, ajeno.cabeceras.get("access-control-allow-origin"));
} else {
  console.log("(Sin ORIGEN no se comprueba CORS. Pásalo así: ORIGEN=https://tu-sitio.pages.dev)\n");
}

// --- Recorrido autenticado (solo si se dio la clave de la caja) ---
if (CLAVE_CAJA) {
  const caja = { "x-clave-caja": CLAVE_CAJA };

  comprobar("el panel sin clave responde 401", 401, (await pedir("GET", "/panel/resumen")).estado);
  const antes = (await pedir("GET", "/panel/resumen", { encabezados: caja })).json;
  comprobar("el panel responde con la clave de la caja", true, antes?.clientes?.totales !== undefined);
  comprobar("las estadísticas responden con la clave de la caja", 7, (await pedir("GET", "/panel/estadisticas", { encabezados: caja })).json?.dias?.length);
  comprobar("la lista de clientes responde con la clave de la caja", true, Array.isArray((await pedir("GET", "/panel/clientes", { encabezados: caja })).json?.clientes));

  const alta = await pedir("POST", "/clientes", { cuerpo: { nombre: "Prueba de humo", telefono: "3000000000", autorizaDatos: true } });
  comprobar("inscribir un cliente (201) y recibir su tarjeta digital", [201, "pwa"], [alta.estado, alta.json?.tarjetaDigital?.tipo]);

  const qr = await pedir("GET", "/caja/qr", { encabezados: caja });
  comprobar("GET /caja/qr con la clave de la caja", 200, qr.estado);

  const sello = await pedir("POST", "/sellos", { cuerpo: { token: alta.json?.token, codigo: qr.json?.codigo } });
  const fueraDeHorario = sello.json?.error?.tipo === "FueraDeHorarioError";
  comprobar(
    fueraDeHorario ? "sellar: fuera del horario de atención (esperado fuera de HORA_APERTURA a HORA_CIERRE)" : "sellar suma 1 sello",
    fueraDeHorario ? 403 : 1,
    fueraDeHorario ? sello.estado : sello.json?.sellos,
  );

  const consulta = await pedir("GET", `/tarjetas/${encodeURIComponent(alta.json?.token ?? "")}`);
  comprobar("consultar la tarjeta devuelve el nombre del cliente", "Prueba de humo", consulta.json?.nombreCliente);

  const despues = (await pedir("GET", "/panel/resumen", { encabezados: caja })).json;
  comprobar("el panel ya cuenta al cliente nuevo", true, despues?.clientes?.totales === (antes?.clientes?.totales ?? 0) + 1);

  console.log("Se creó un cliente 'Prueba de humo'. Bórralo después (ver el SQL al inicio de este archivo).\n");
} else {
  console.log("(Sin CLAVE_CAJA solo se hicieron las comprobaciones públicas.)\n");
}

for (const r of resultados) {
  console.log(`${r.ok ? "OK   " : "FALLA"}  ${r.nombre}${r.ok ? "" : `  (esperado ${JSON.stringify(r.esperado)}, real ${JSON.stringify(r.real)})`}`);
}
const fallos = resultados.filter((r) => !r.ok).length;
console.log(fallos === 0 ? `\nTODO BIEN: ${resultados.length} comprobaciones` : `\n${fallos} de ${resultados.length} comprobaciones fallaron`);
process.exitCode = fallos === 0 ? 0 : 1;
