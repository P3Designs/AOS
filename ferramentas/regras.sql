-- Textos das regras para a equipa: a app descarrega-os sozinha com o código de equipa (vem no link de convite).
-- As chaves não estão aqui: ficam em dados/chave-equipa.txt e dados/chave-admin.txt (privados) e põem-se na tabela à mão.
create table if not exists public.muster_regras (
  id int primary key default 1 check (id = 1),
  versao text not null,
  dados jsonb not null,
  atualizado timestamptz not null default now()
);
create table if not exists public.muster_chaves (tipo text primary key, chave text not null);
alter table public.muster_regras enable row level security;
alter table public.muster_chaves enable row level security;
revoke all on public.muster_regras from anon, authenticated;
revoke all on public.muster_chaves from anon, authenticated;

create or replace function public.muster_equipa_ok(p text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from muster_chaves where tipo = 'equipa' and chave = upper(p))
$$;
-- Só a versão (md5 do conteúdo): a app descarrega o resto quando muda. null se o código estiver errado.
create or replace function public.muster_regras_versao(p_equipa text) returns text
language sql stable security definer set search_path = public as $$
  select versao from muster_regras where muster_equipa_ok(p_equipa)
$$;
create or replace function public.muster_regras_ler(p_equipa text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('versao', versao, 'dados', dados) from muster_regras where muster_equipa_ok(p_equipa)
$$;
-- Para subir uma versão nova (ferramentas/subir_regras.py), com a chave de administração.
create or replace function public.muster_regras_gravar(p_admin text, p_dados jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare v text := md5(p_dados::text);
begin
  if not exists (select 1 from muster_chaves where tipo = 'admin' and chave = p_admin) then raise exception 'sem acesso'; end if;
  insert into muster_regras (id, versao, dados) values (1, v, p_dados)
    on conflict (id) do update set versao = v, dados = p_dados, atualizado = now();
  return v;
end $$;

revoke all on function public.muster_equipa_ok(text) from public;
revoke all on function public.muster_regras_versao(text) from public;
revoke all on function public.muster_regras_ler(text) from public;
revoke all on function public.muster_regras_gravar(text, jsonb) from public;
grant execute on function public.muster_regras_versao(text) to anon;
grant execute on function public.muster_regras_ler(text) to anon;
grant execute on function public.muster_regras_gravar(text, jsonb) to anon;
