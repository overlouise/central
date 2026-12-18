-- Central overlouise — configuração do banco no Supabase.
-- Cole tudo no SQL Editor do Supabase e clique em "Run". Pode rodar mais de uma vez sem problema.

-- 1) Tabela única com todos os dados da central (projetos, planejamento, financeiro, configurações).
--    Cada linha é um "documento": path = 'colecao/id' e data = o conteúdo em JSON.
create table if not exists public.docs (
  owner      uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  path       text        not null check (path ~ '^[A-Za-z0-9_-]{1,120}/[A-Za-z0-9_-]{1,160}$'),
  data       jsonb       not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (owner, path)
);

-- 2) Segurança: cada pessoa só enxerga e altera os próprios dados.
alter table public.docs enable row level security;

drop policy if exists "docs: ler os meus"      on public.docs;
drop policy if exists "docs: criar os meus"    on public.docs;
drop policy if exists "docs: alterar os meus"  on public.docs;
drop policy if exists "docs: apagar os meus"   on public.docs;

create policy "docs: ler os meus"     on public.docs for select to authenticated using (owner = auth.uid());
create policy "docs: criar os meus"   on public.docs for insert to authenticated with check (owner = auth.uid());
create policy "docs: alterar os meus" on public.docs for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy "docs: apagar os meus"  on public.docs for delete to authenticated using (owner = auth.uid());

revoke all on public.docs from anon;
grant select, insert, update, delete on public.docs to authenticated;

-- 3) Data da última alteração.
create or replace function public.docs_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists docs_touch on public.docs;
create trigger docs_touch before update on public.docs for each row execute function public.docs_touch();

-- 4) Atualização em tempo real entre aparelhos (celular e computador).
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;

-- 5) Arquivos dos projetos (aba "Arquivos"): pasta privada, cada pessoa só acessa a própria.
insert into storage.buckets (id, name, public, file_size_limit)
values ('arquivos', 'arquivos', false, 52428800)
on conflict (id) do nothing;

drop policy if exists "arquivos: ler os meus"     on storage.objects;
drop policy if exists "arquivos: enviar os meus"  on storage.objects;
drop policy if exists "arquivos: alterar os meus" on storage.objects;
drop policy if exists "arquivos: apagar os meus"  on storage.objects;

create policy "arquivos: ler os meus"     on storage.objects for select to authenticated using (bucket_id = 'arquivos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "arquivos: enviar os meus"  on storage.objects for insert to authenticated with check (bucket_id = 'arquivos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "arquivos: alterar os meus" on storage.objects for update to authenticated using (bucket_id = 'arquivos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "arquivos: apagar os meus"  on storage.objects for delete to authenticated using (bucket_id = 'arquivos' and (storage.foldername(name))[1] = auth.uid()::text);
