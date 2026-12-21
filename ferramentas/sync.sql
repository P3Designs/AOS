-- Sincronização da Muster: corre-se uma vez no SQL Editor do Supabase.
-- A tabela fica fechada; só se lhe chega pelas duas funções, sempre com o código. Sem o código não se lê nem se lista nada.

create table if not exists public.muster_sync (
  codigo text primary key check (codigo ~ '^[A-Z0-9]{4}(-[A-Z0-9]{4}){4}$'),
  dados jsonb not null,
  versao int not null default 1,
  atualizado timestamptz not null default now()
);
alter table public.muster_sync enable row level security;
revoke all on public.muster_sync from anon, authenticated;

create or replace function public.muster_ler(p_codigo text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('dados', dados, 'versao', versao) from muster_sync where codigo = p_codigo
$$;

-- Só o número da versão (0 se não houver): a app pergunta isto primeiro e só descarrega tudo quando mudou.
create or replace function public.muster_versao(p_codigo text) returns int
language sql stable security definer set search_path = public as $$
  select coalesce((select versao from muster_sync where codigo = p_codigo), 0)
$$;

-- Grava só se a versão for a que o dispositivo leu; senão devolve -1 e ele volta a ler e a juntar.
create or replace function public.muster_gravar(p_codigo text, p_dados jsonb, p_versao int) returns int
language plpgsql security definer set search_path = public as $$
declare v int;
begin
  if p_codigo !~ '^[A-Z0-9]{4}(-[A-Z0-9]{4}){4}$' then raise exception 'codigo invalido'; end if;
  if octet_length(p_dados::text) > 3000000 then raise exception 'demasiado grande'; end if;
  if p_versao = 0 then
    insert into muster_sync (codigo, dados) values (p_codigo, p_dados) on conflict do nothing returning versao into v;
  else
    update muster_sync set dados = p_dados, versao = versao + 1, atualizado = now()
      where codigo = p_codigo and versao = p_versao returning versao into v;
  end if;
  return coalesce(v, -1);
end $$;

revoke all on function public.muster_ler(text) from public;
revoke all on function public.muster_gravar(text, jsonb, int) from public;
revoke all on function public.muster_versao(text) from public;
grant execute on function public.muster_ler(text) to anon;
grant execute on function public.muster_gravar(text, jsonb, int) to anon;
grant execute on function public.muster_versao(text) to anon;
