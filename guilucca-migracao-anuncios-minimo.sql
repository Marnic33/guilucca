-- ============================================================================
-- Guilucca Flow OS — MIGRAÇÃO: anúncios de parceiros + pedido mínimo
-- SEGURO: não apaga nada. Cole numa ABA NOVA do SQL Editor → Run
-- ============================================================================

create table if not exists anuncios (
  id                uuid primary key default gen_random_uuid(),
  titulo            text not null default '',
  texto             text not null default '',
  imagem_url        text,
  anunciante        text not null default '',
  botao_texto       text not null default 'Clique aqui e saiba mais',
  destino           text not null default 'whatsapp',   -- 'whatsapp' ou 'site'
  whatsapp          text not null default '',
  mensagem          text not null default '',
  url               text not null default '',
  no_acompanhamento boolean not null default true,      -- tela de acompanhamento do pedido
  no_cardapio       boolean not null default false,     -- fim do cardápio
  ativo             boolean not null default true,
  visualizacoes     integer not null default 0,
  cliques           integer not null default 0,
  created_at        timestamptz default now()
);

alter table anuncios enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where tablename='anuncios' and policyname='leitura publica anuncios') then
    create policy "leitura publica anuncios" on anuncios for select using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='anuncios' and policyname='escrita publica anuncios') then
    create policy "escrita publica anuncios" on anuncios for all using (true) with check (true);
  end if;
end $$;

-- Conta visualização ou clique de forma atômica (sem perder contagem com acessos simultâneos)
create or replace function anuncio_registrar(p_id uuid, p_tipo text)
returns void
language sql
security definer
set search_path = public
as $$
  update anuncios set
    cliques       = cliques       + case when p_tipo = 'clique'       then 1 else 0 end,
    visualizacoes = visualizacoes + case when p_tipo = 'visualizacao' then 1 else 0 end
  where id = p_id;
$$;

grant execute on function anuncio_registrar(uuid, text) to anon, authenticated;

-- Garante a coluna do anunciante (caso a tabela já existisse)
alter table anuncios add column if not exists anunciante text not null default '';

-- ---------------------------------------------------------------------------
-- PEDIDO MÍNIMO (Aparência → Entrega)
-- ---------------------------------------------------------------------------
alter table settings add column if not exists pedido_minimo numeric not null default 0;
alter table settings add column if not exists pedido_minimo_modo text not null default 'todos'; -- 'todos' ou 'entrega'
