# GymHadez

PWA de academia: fichas, aparelhos, séries, cargas, troca de exercícios, descanso cronometrado, peso corporal e histórico. HTML, CSS e JavaScript puros, sem build.

**App:** https://omedeiroz.github.io/gymhadez/

## Instalar no iPhone

Abra o link no Safari, toque em Compartilhar e em **Adicionar à Tela de Início**. Crie a conta já pelo ícone: o app instalado guarda os dados separado do Safari.

## Arquivos

- `store.js`: contas e dados (hoje em `localStorage`, só no aparelho). É o único ponto a trocar para usar um servidor.
- `data.js`: biblioteca de exercícios e modelo ABC
- `timer.js`: som e tela acesa
- `app.js`: telas e ações
- `sw.js`: uso offline e atualização

## Publicar uma versão

Mude o número em `version.js` e em `sw.js` e faça push. O app instalado se atualiza sozinho ao ser aberto.

## Rodar localmente

`python3 -m http.server`
