# Quem Matou os da Firma? — Multiplayer automático

Versão beta sem central/administrador. Cada participante entra pelo próprio celular. Um jogador cria a sala, recebe o código e o QR Code, e qualquer participante pode iniciar quando houver pelo menos 4 jogadores.

## Como funciona
- O servidor distribui os papéis em segredo.
- A noite dura 45 segundos, a discussão 75 segundos e a votação 30 segundos.
- As fases avançam automaticamente; ninguém precisa controlar o jogo em um computador.
- Todos veem o placar público, os jogadores vivos/eliminados e os acontecimentos.
- Papéis dos jogadores vivos e o chat dos assassinos permanecem privados.
- A TV é opcional: abra `/tv?room=CODIGO` para acompanhar a partida e exibir o QR Code durante o lobby.

## Publicar no Render
- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`
- Health check: `/health`

## Executar localmente
1. Instale Node.js 18 ou superior.
2. Na pasta do projeto, execute `npm install`.
3. Execute `npm start`.
4. Abra `http://localhost:3000`.

## Observações da versão beta
As salas ficam na memória do processo. Se o serviço reiniciar, as partidas em andamento são perdidas. O plano gratuito de hospedagem pode suspender o serviço quando inativo. Recomendado testar com 4 ou mais celulares antes de uma partida real. Esta versão implementa fases automáticas e placar público básico; recursos avançados de algumas funções/roles ainda podem precisar de balanceamento e testes.

## Deploy no Render (GitHub)
`package.json`, `server.js` e a pasta `public/` precisam ficar na **raiz do repositório** (não dentro de outra pasta). Se estiverem em uma subpasta, defina **Root Directory** no Render com o nome dela. Ao subir pelo site do GitHub, arraste a pasta `public` inteira para manter a estrutura.

## Novidades
- Escolha de personagem no lobby (10 personagens, cada um só pode ser escolhido por uma pessoa).
- Revelação de função estilo Among Us, com animação e som.
- Chat da firma (só os vivos falam na discussão — mortos não falam) e canal secreto dos assassinos.
- Efeitos sonoros sintetizados (botão 🔊 para silenciar) e animações de morte/vitória.
- Sair da sala e voltar com o mesmo nome (a função e o personagem são mantidos). Jogar novamente ao fim da partida.
- Para testar rápido: `PHASE_SCALE=0.2 npm start` encurta todas as fases.

## Versão 3
- Até 15 jogadores (3 assassinos a partir de 11 jogadores).
- Capa e 10 personagens recortados da arte da capa (`public/capa.jpg`, `public/personagens/`), mais 5 extras ilustrados. Sem nomes: cada jogador usa o próprio nome.
- Tutorial na TV antes da partida (pode ser pulado na TV, com ENTER, ou por qualquer jogador no celular), ou iniciar direto sem tutorial.
- Cena de morte impactante (flash, tremor, corte, sangue, caveira) com som.
- Para trocar um personagem extra por arte própria, edite `public/characters.js` (campo `img`).

## Versão 4 — Missões, objetos e investigação

- **1 ou 2 assassinos**: escolhido no lobby (2 exigem 6+ jogadores). Com 2, eles se conhecem, precisam escolher a *mesma vítima* e os moradores só vencem quando os dois caem.
- **Missões secretas** (privadas, sorteadas a cada partida): roubar, trocar, entregar, fazer alguém entregar, dizer uma palavra, investigar sem ser notado, gestos/ações físicas. Assassinos têm missões exclusivas (ex.: incriminar um inocente plantando 🔪/🧤).
- **Objetos e inventário** (chaves, bilhetes, fotos, documentos, objetos pessoais, pistas, itens misteriosos). Cada objeto tem um segredo que só o dono vê ao verificar. Pistas 🧩 revelam um inocente.
- **Ações** (aba AÇÕES): roubar (65%), trocar (com aceite), entregar, investigar, acusar (público, 1 por rodada). 2 ações por fase.
- **Tutorial**: na TV, 9 cenas animadas; no celular, tutorial interativo (botão ❓) que se aprende tocando.
- **Abertura em vídeo** na TV (`public/media/intro.mp4`) ao conectar na sala, com botão de pular.
- 18 personagens para escolher (jogo continua com até 15 jogadores).
- Privacidade: `state` público nunca contém itens/missões; tudo privado vai pelo evento `private` só para o dono.
