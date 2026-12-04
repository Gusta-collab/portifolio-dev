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

No controle, Start abre o menu, o direcional ou o analógico esquerdo move a caveira, A (× no PlayStation) confirma e B (○) volta ao menu anterior. Com o mouse, clique diretamente nas opções do menu. Durante a fase, clique na imagem para capturar o mouse e mova-o para os lados para girar a visão. Esc libera o cursor.

No analógico da tela, arraste para a frente ou para trás para andar e para os lados para virar. Arraste na diagonal para andar e virar ao mesmo tempo. Perto da borda superior ou inferior, o personagem corre. No menu, incline o analógico para escolher uma opção e confirme com ENT.

Em `doom/`, `index.html` abre o jogo, `websockets-doom.js` carrega o motor `websockets-doom.wasm`, `DOOM1.WAD` contém o episódio e `default.cfg` define os controles e as opções de áudio e vídeo. O arquivo `controls.js` adapta os controles e o mouse ao menu. Ele lê a posição das linhas no próprio motor. Ao trocar o WASM, confira os endereços dos símbolos em `controls.js` e teste a seleção na primeira e na última linha do menu.

A pasta também inclui as licenças do motor e dos dados. Os créditos, as origens dos arquivos e o SHA-256 do WAD estão em [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).
