# Central overlouise

Central pessoal da Ana Helouise: projetos, planejamento mensal de conteúdo, financeiro e perfil.
Feita para usar principalmente no celular, e pode ser instalada como app (PWA).

- **Site:** hospedado na Vercel, direto deste repositório (sem etapa de build).
- **Dados e login:** Supabase (banco + autenticação + arquivos).

## Estrutura

| Arquivo | O que é |
|---|---|
| `index.html` | A central (gerada a partir de `tools/central.html`) |
| `cloud.js` | Liga a central ao Supabase: login, dados em tempo real, arquivos e downloads |
| `config.js` | Endereço e chave pública do Supabase |
| `sw.js`, `manifest.webmanifest`, `icons/` | O app instalável (PWA) |
| `supabase/setup.sql` | Cria a tabela, as regras de segurança e a pasta de arquivos no Supabase |
| `tools/` | Fonte da central e script que gera o `index.html` |

## Colocar no ar (uma vez só)

1. **Supabase** — crie um projeto gratuito em supabase.com.
   - Em **SQL Editor**, cole o conteúdo de `supabase/setup.sql` e clique em **Run**.
   - Em **Project Settings → API**, copie a **Project URL** e a chave **anon public** e coloque em `config.js`.
     Nunca use a chave `service_role` aqui.
   - Em **Authentication → URL Configuration**, coloque o endereço do site da Vercel em **Site URL**.
2. **Vercel** — **Add New → Project**, importe este repositório e clique em **Deploy**
   (Framework: *Other*, sem comando de build). Cada envio para a branch `main` atualiza o site sozinho.
3. **Primeiro acesso** — abra o site, toque em **Primeiro acesso** e crie sua conta.
   Depois, no Supabase, em **Authentication → Sign In / Providers**, desligue **Allow new users to sign up**
   para ninguém mais conseguir criar conta.
4. **Trazer os dados** — na central do Claude, vá em **Meu perfil → Dados → Baixar backup**.
   No site, em **Meu perfil → Dados → Restaurar backup**, escolha o arquivo e confirme com o PIN.
   Projetos, planejamento, financeiro, perfil e senhas vêm juntos.

## Instalar no celular

- **iPhone (Safari):** botão Compartilhar → **Adicionar à Tela de Início**.
- **Android (Chrome):** menu ⋮ → **Instalar app** (ou **Adicionar à tela inicial**).

## Atualizar

As mudanças são feitas em `tools/central.html`; depois rode `python3 tools/build.py`
para gerar o `index.html` e envie para o GitHub. O app instalado se atualiza sozinho ao abrir.
