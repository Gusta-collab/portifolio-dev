# Portfólio — Gustavo Alexandre

Este diretório contém o site completo: HTML, CSS, JavaScript, imagens, ícones, áudio e avisos de licença. Os arquivos de mídia ficam em `assets/`, separados por tipo. Não há dependências de build.

Para visualizar localmente com Node.js:

```sh
node preview.mjs
```

Execute o comando de dentro deste diretório e abra `http://127.0.0.1:4173`. Para encerrar, use `Ctrl+C` no terminal.

O tema claro/escuro é salvo no navegador. Os cards de projetos abrem com o mouse, teclado ou toque. Os efeitos dos tubarões ficam em `assets/js/shark-effects.js`.

## Doom no navegador

A página `doom/` roda o motor Chocolate Doom em WebAssembly com o `DOOM1.WAD` original da edição shareware v1.9. Ela inclui o primeiro episódio do jogo clássico. Tudo é servido por este repositório; o primeiro carregamento baixa aproximadamente 12 MB. O jogo também funciona com `node preview.mjs` e no GitHub Pages, sem build.

Para publicar no GitHub Pages, configure o repositório em **Settings → Pages → Deploy from a branch → main → /(root)**. O endereço do jogo será `https://gusta-collab.github.io/portifolio-dev/doom/` após o envio dos arquivos.

Em `doom/`, `index.html` abre o jogo, `websockets-doom.js` carrega o motor `websockets-doom.wasm`, `DOOM1.WAD` contém o episódio e `default.cfg` define os controles e as opções de áudio e vídeo. A pasta também inclui as licenças do motor e dos dados. Os créditos, as origens dos arquivos e o SHA-256 do WAD estão em [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).
