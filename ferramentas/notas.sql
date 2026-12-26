-- Notas da equipa: correções, notas às listas sugeridas, dicas por match-up, erros e listas novas.
-- Quem tem o código de equipa envia; o administrador aprova na app (chave de administração em muster_chaves).
-- O que um autor de confiança envia fica logo aprovado. As tabelas estão fechadas: só se chega pelas funções.
create table if not exists public.muster_notas (
  id bigserial primary key,
  criado timestamptz not null default now(),
  autor text not null,            -- id ao acaso do aparelho (24 letras), não é o código de sincronização
  nome text not null,
  tipo text not null check (tipo in ('nota', 'corr', 'dica', 'erro', 'lista')),
  alvo text not null,
  texto text not null default '',
  ctx text not null default '',   -- de onde veio (página, secção), para o administrador perceber
  lista jsonb,
  estado text not null default 'pendente' check (estado in ('pendente', 'aprovada', 'rejeitada')),
  revisto timestamptz
);
create index if not exists muster_notas_estado on public.muster_notas (estado, id);
create table if not exists public.muster_confianca (autor text primary key, nome text not null, desde timestamptz not null default now());
alter table public.muster_notas enable row level security;
alter table public.muster_confianca enable row level security;
revoke all on public.muster_notas from anon, authenticated;
revoke all on public.muster_confianca from anon, authenticated;

create or replace function public.muster_admin_ok(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from muster_chaves where tipo = 'admin' and chave = p)
$$;

-- Enviar: devolve o estado ('aprovada' para autores de confiança, senão 'pendente').
create or replace function public.muster_nota_enviar(p_equipa text, p_autor text, p_nome text, p_tipo text, p_alvo text, p_texto text, p_ctx text, p_lista jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare e text;
begin
  if not muster_equipa_ok(p_equipa) then raise exception 'sem acesso'; end if;
  if p_autor !~ '^[a-z0-9]{24}$' or length(trim(coalesce(p_nome, ''))) < 2 then raise exception 'autor'; end if;
  if (select count(*) from muster_notas where autor = p_autor and estado = 'pendente') >= 30 then raise exception 'demasiadas'; end if;
  if length(coalesce(p_texto, '')) > 2000 or length(coalesce(p_alvo, '')) > 120 or length(coalesce(p_ctx, '')) > 4000 or length(coalesce(p_lista::text, '')) > 30000 then raise exception 'grande'; end if;
  if p_tipo <> 'lista' and length(trim(coalesce(p_texto, ''))) < 3 then raise exception 'vazio'; end if;
  e := case when exists (select 1 from muster_confianca where autor = p_autor) then 'aprovada' else 'pendente' end;
  insert into muster_notas (autor, nome, tipo, alvo, texto, ctx, lista, estado, revisto)
    values (p_autor, left(trim(p_nome), 40), p_tipo, p_alvo, coalesce(p_texto, ''), coalesce(p_ctx, ''), p_lista, e, case when e = 'aprovada' then now() end);
  return e;
end $$;

-- As aprovadas que se mostram a todos (correções às análises e erros ficam só para o administrador).
create or replace function public.muster_notas_versao(p_equipa text) returns text
language sql stable security definer set search_path = public as $$
  select md5(coalesce(string_agg(id::text || estado || coalesce(revisto::text, ''), ',' order by id), '')) from muster_notas
   where muster_equipa_ok(p_equipa) and estado = 'aprovada' and tipo in ('nota', 'corr', 'dica', 'lista') and alvo not like 'analise:%'
$$;
create or replace function public.muster_notas_ler(p_equipa text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'd', criado::date, 'nome', nome, 'tipo', tipo, 'alvo', alvo, 'texto', texto, 'lista', lista) order by id), '[]'::jsonb) from muster_notas
   where muster_equipa_ok(p_equipa) and estado = 'aprovada' and tipo in ('nota', 'corr', 'dica', 'lista') and alvo not like 'analise:%'
$$;
-- O que este autor enviou, com o estado, para ver se já foi aprovado.
create or replace function public.muster_notas_minhas(p_equipa text, p_autor text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'd', criado::date, 'tipo', tipo, 'alvo', alvo, 'texto', left(texto, 200), 'estado', estado) order by id desc), '[]'::jsonb)
    from (select * from muster_notas where muster_equipa_ok(p_equipa) and autor = p_autor order by id desc limit 50) x
$$;

-- Administração: tudo o que está à espera, as últimas revistas e os autores.
create or replace function public.muster_admin_ler(p_admin text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not muster_admin_ok(p_admin) then raise exception 'sem acesso'; end if;
  return jsonb_build_object(
    'pendentes', (select coalesce(jsonb_agg(to_jsonb(n) order by id), '[]'::jsonb) from muster_notas n where estado = 'pendente'),
    'revistas', (select coalesce(jsonb_agg(x order by (x->>'id')::bigint desc), '[]'::jsonb) from (select to_jsonb(n) - 'lista' as x from muster_notas n where estado <> 'pendente' order by id desc limit 60) y),
    'autores', (select coalesce(jsonb_agg(jsonb_build_object('autor', a.autor, 'nome', a.nome, 'n', a.n, 'ok', a.ok, 'conf', exists (select 1 from muster_confianca c where c.autor = a.autor)) order by a.nome), '[]'::jsonb)
                  from (select autor, (array_agg(nome order by id desc))[1] nome, count(*) n, count(*) filter (where estado = 'aprovada') ok from muster_notas group by autor) a));
end $$;
create or replace function public.muster_admin_rever(p_admin text, p_id bigint, p_estado text) returns text
language plpgsql security definer set search_path = public as $$
begin
  if not muster_admin_ok(p_admin) then raise exception 'sem acesso'; end if;
  if p_estado not in ('pendente', 'aprovada', 'rejeitada') then raise exception 'estado'; end if;
  update muster_notas set estado = p_estado, revisto = now() where id = p_id;
  return p_estado;
end $$;
create or replace function public.muster_admin_confianca(p_admin text, p_autor text, p_nome text, p_sim boolean) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not muster_admin_ok(p_admin) then raise exception 'sem acesso'; end if;
  if p_sim then insert into muster_confianca (autor, nome) values (p_autor, left(coalesce(p_nome, ''), 40)) on conflict (autor) do update set nome = excluded.nome;
  else delete from muster_confianca where autor = p_autor; end if;
  return p_sim;
end $$;

revoke all on function public.muster_admin_ok(text) from public;
revoke all on function public.muster_nota_enviar(text, text, text, text, text, text, text, jsonb) from public;
revoke all on function public.muster_notas_versao(text) from public;
revoke all on function public.muster_notas_ler(text) from public;
revoke all on function public.muster_notas_minhas(text, text) from public;
revoke all on function public.muster_admin_ler(text) from public;
revoke all on function public.muster_admin_rever(text, bigint, text) from public;
revoke all on function public.muster_admin_confianca(text, text, text, boolean) from public;
grant execute on function public.muster_nota_enviar(text, text, text, text, text, text, text, jsonb) to anon;
grant execute on function public.muster_notas_versao(text) to anon;
grant execute on function public.muster_notas_ler(text) to anon;
grant execute on function public.muster_notas_minhas(text, text) to anon;
grant execute on function public.muster_admin_ler(text) to anon;
grant execute on function public.muster_admin_rever(text, bigint, text) to anon;
grant execute on function public.muster_admin_confianca(text, text, text, boolean) to anon;
