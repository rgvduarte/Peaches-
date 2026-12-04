# Peaches

Plataforma de treino pessoal da Daniela. Treinos diários de 10 a 20 minutos gerados à medida, em casa com passadeira, elásticos e kettlebell de 16 kg. Ligados ao Strava, à band Amazfit (via Zepp) e à balança de bioimpedância Amazfit.

## O que faz

- **Treino do dia**: circuito de 10, 15 ou 20 minutos com aquecimento, bloco principal e retorno à calma. Escolhe as zonas (glúteos, pernas, core, braços e costas, cardio, mobilidade) ou deixa a Peaches decidir com base nos objetivos, no que foi menos treinado na semana e na carga do Strava de ontem.
- **Adaptação**: depois de cada treino a Daniela diz se foi leve, na medida ou duro. O nível (1 a 5) ajusta tempos de trabalho/descanso e dificuldade dos exercícios. Respeita material disponível e cuidados (joelhos, lombar, pulsos, sem saltos).
- **Prontidão**: pontuação diária a partir do sono, frequência cardíaca de repouso e carga do dia anterior. Dia mau = treino mais suave e mobilidade.
- **Dicas diárias**: sono, passos, recuperação depois de atividades fortes no Strava, proteína e água calculadas pelo peso da balança, tendências de gordura e músculo.
- **Player**: demo animada de cada exercício, temporizador, voz em português, bips de contagem, aviso para trocar de lado, ecrã sempre ligado. No descanso mostra a demo do exercício seguinte.
- **Demos**: animações desenhadas em código (`src/lib/demos.ts`, `src/components/Demo.tsx`). Sem vídeos externos, funcionam offline e não quebram. Galeria completa em `#demos`. No plano, tocar num exercício abre a demo e as indicações.
- **Registo no Strava**: cada treino com 5 min ou mais fica no Strava. Se a band gravou o treino (Zepp para Strava), a Peaches renomeia essa atividade e junta a lista de exercícios. Se não houver atividade da band 90 min depois, cria uma atividade manual de treino de força. Funciona com conta Strava gratuita.
- **Progresso e Corpo**: sequência de dias, minutos por semana (Peaches e Strava), equilíbrio por zona, histórico, gráficos de peso, gordura, músculo e água, sono de 14 noites, passos.

## Como os dados entram

| Fonte | Caminho |
| --- | --- |
| Strava | OAuth oficial (leitura e escrita de atividades). Sincroniza de hora a hora e regista cada treino. Conta gratuita chega. |
| Helio Strap (treinos) | Zepp, Perfil, Adicionar contas, Strava. Os treinos passam pelo Strava. |
| Helio Strap (sono, FC, passos) e balança Amazfit | A Zepp não tem API pública. Exportação de dados da conta Zepp (CSV), importada no separador Ligações. Pesagens também podem ser registadas à mão. |

## Arquitetura

- `src/` app React + TypeScript (Vite). Local-first: funciona sem servidor, dados no navegador.
- `server/handler.ts` servidor portátil (Request/Response): OAuth do Strava, refresh de tokens, registo de treinos, estado partilhado entre telemóvel e computador. Protegido por código de acesso.
- `supabase/functions/peaches/` adaptador Supabase Edge Function (guarda em Postgres, tabela `peaches_kv`). `handler.ts` é copiado com `npm run sync:fn`.
- `worker/index.ts` adaptador Cloudflare Worker (guarda em KV).

## Ligar o Strava (Supabase, plano grátis)

1. Criar a conta Strava da Daniela (gratuita). Em https://www.strava.com/settings/api criar uma app. "Authorization Callback Domain": `<ref>.supabase.co`.
2. No projeto Supabase: aplicar `supabase/migrations/20261204000000_peaches_kv.sql` e publicar a função `peaches` com verificação JWT desligada.
3. Segredos da função: `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET`, `APP_PASSCODE` (código da Daniela), `SESSION_SECRET` (texto aleatório longo), `APP_URL` (`https://rgvduarte.github.io/Peaches-/`).
4. Na app, Ligações: colar `https://<ref>.supabase.co/functions/v1/peaches` como servidor, entrar com o código e ligar o Strava. Manter marcada a permissão de carregar atividades.
5. Na Zepp: Perfil, Adicionar contas, Strava. Em cada treino, iniciar o treino na band.

## Publicar (Cloudflare, plano grátis)

1. Criar a app no Strava em https://www.strava.com/settings/api. Em "Authorization Callback Domain" pôr o domínio final (por exemplo `peaches.<conta>.workers.dev`).
2. Instalar e entrar:
   ```bash
   npm install
   npx wrangler login
   npx wrangler kv namespace create PEACHES   # copiar o id para wrangler.toml
   ```
3. Segredos:
   ```bash
   npx wrangler secret put STRAVA_CLIENT_ID
   npx wrangler secret put STRAVA_CLIENT_SECRET
   npx wrangler secret put APP_PASSCODE      # código que a Daniela usa para entrar
   npx wrangler secret put SESSION_SECRET    # texto aleatório longo
   ```
4. `npm run deploy`
5. No iPhone: abrir o link no Safari, Partilhar, Adicionar ao ecrã principal.

## Versão GitHub Pages

Build estático em `docs/` (`npm run build:pages`). Em Settings, Pages: Source "Deploy from a branch", branch `gd/practical-gauss-ooz30l`, pasta `/docs`. URL: https://rgvduarte.github.io/Peaches-/

Sem servidor, treinos, progresso, importação da Zepp e pesagens funcionam com dados guardados no navegador. Para o Strava, ligar a um servidor (Supabase ou Cloudflare, ver acima): o segredo da app Strava não pode estar no navegador.

## Desenvolvimento

```bash
npm run dev        # app em http://localhost:5173 (sem servidor: modo local)
npm run worker:dev # app + Worker em http://localhost:8787 (criar .dev.vars com os segredos)
npm test           # gerador (3456 combinações), importador da Zepp e servidor com Strava simulado
```

As dicas são orientação geral de bem-estar e não substituem aconselhamento médico.
