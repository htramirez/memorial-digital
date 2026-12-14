# Memorial Digital

## Atualizar fotografias

1. Adicione as imagens à pasta `assets`.
2. Inclua o ano no nome do arquivo, por exemplo `03 2022.jpg` ou `foto (2) 2026.webp`.
3. Antes de publicar, execute `python build.py`.
4. Publique o site junto com o arquivo gerado `assets/photo-manifest.json`.

O gerador reconhece JPEG, PNG, WebP, AVIF, GIF, BMP e SVG; ordena por ano e número no nome; e não associa arquivos sem um ano entre 2022 e 2026. Não há limite de fotografias por ano.

Como o site é estático, a hospedagem não consegue descobrir novos arquivos da pasta em tempo de execução. Por isso, imagens adicionadas após uma publicação só aparecerão depois de executar `python build.py` e publicar também o manifesto atualizado.

Para validar a leitura dos nomes e a ordenação, execute `python -m unittest -v test_build.py`.

## Atualizar vídeos

Adicione ou substitua os arquivos `assets/videos/1.mp4`, `assets/videos/2.mp4` e `assets/videos/3.mp4`. Os players usam esses caminhos fixos e os controles nativos do navegador; não é necessário editar HTML/JavaScript nem executar `python build.py` para os vídeos. Inclua a pasta `assets/videos` ao publicar.

## Publicar no GitHub Pages

1. Execute `python build.py` e publique o `index.html`, `styles.css`, `script.js` e toda a pasta `assets`, incluindo `photo-manifest.json` e `videos/`.
2. No GitHub, abra **Settings → Pages**, escolha **Deploy from a branch**, selecione `main` e a pasta `/(root)`, e salve.
3. O GitHub Pages serve os arquivos estáticos; Python não é necessário no site publicado. O `build.py` só é usado antes da publicação para atualizar o manifesto fotográfico. Os vídeos são arquivos estáticos referenciados diretamente, sem manifesto próprio.
