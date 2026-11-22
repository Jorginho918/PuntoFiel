-- PuntoFiel · esquema de la base de datos (Supabase / PostgreSQL)
-- Cómo usarlo: Supabase > SQL Editor > pegar todo este archivo > Run.
-- Es seguro correrlo más de una vez (usa "if not exists").
--
-- Seguridad: solo la API (con la clave de servicio, SUPABASE_SERVICE_KEY) toca estas
-- tablas. Se activa RLS SIN políticas, así que la clave pública (anon) no puede leer
-- ni escribir nada. Nunca pongas la clave de servicio en el navegador ni en Git.

create table if not exists clientes (
  id                 text primary key,
  nombre             text        not null,
  telefono           text        not null,
  fecha_autorizacion timestamptz not null,
  fecha_nacimiento   date
);

create table if not exists tarjetas (
  id            text primary key,
  cliente_id    text    not null references clientes (id) on delete cascade,
  token         text    not null unique,
  sellos        integer not null default 0 check (sellos >= 0),
  estado        text    not null check (estado in ('activa', 'premio_disponible', 'bloqueada')),
  -- Solo para tarjetas bloqueadas: el estado al que vuelven al desbloquearse.
  estado_previo text    check (estado_previo in ('activa', 'premio_disponible')),
  -- Bloqueo optimista: sube en 1 con cada cambio; evita perder sellos si dos escaneos coinciden.
  version       integer not null default 0,
  creada_en     timestamptz not null default now(),
  check ((estado = 'bloqueada') = (estado_previo is not null))
);

create table if not exists movimientos_sello (
  id         text primary key,
  tarjeta_id text        not null references tarjetas (id) on delete cascade,
  cantidad   integer     not null check (cantidad > 0),
  fecha      timestamptz not null,
  origen     text        not null
);
create index if not exists movimientos_por_tarjeta on movimientos_sello (tarjeta_id, fecha);

create table if not exists canjes (
  id         text primary key,
  tarjeta_id text        not null references tarjetas (id) on delete cascade,
  recompensa text        not null,
  fecha      timestamptz not null
);

create table if not exists tarjetas_digitales (
  tarjeta_id text primary key references tarjetas (id) on delete cascade,
  tipo       text not null
);

-- Códigos del QR ya gastados. La clave primaria hace atómico el "primero que llega gana".
create table if not exists codigos_usados (
  identificador text primary key,
  vence_en      timestamptz not null
);
create index if not exists codigos_usados_vencimiento on codigos_usados (vence_en);

alter table clientes           enable row level security;
alter table tarjetas           enable row level security;
alter table movimientos_sello  enable row level security;
alter table canjes             enable row level security;
alter table tarjetas_digitales enable row level security;
alter table codigos_usados     enable row level security;

-- La clave de servicio (service_role) es la ÚNICA que usa la API. Se le dan permisos de forma explícita
-- porque un proyecto nuevo puede venir con "Grant API access to new tables automatically" apagado.
-- La clave pública (anon) y los usuarios autenticados NO reciben ningún permiso sobre estas tablas.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;

-- Mantenimiento opcional: borrar códigos que ya vencieron (no se pueden volver a usar).
--   delete from codigos_usados where vence_en < now();
-- Limpiar los datos que dejan las pruebas de contrato (solo en un proyecto de pruebas):
--   delete from clientes where id like 'c-%';
--   delete from codigos_usados where identificador like 'codigo-%' or identificador like 'otro-%';
