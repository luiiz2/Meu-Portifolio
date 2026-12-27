# Luiz Artur · Portfólio

[Site de produção](https://luiz-artur.vercel.app/) · [GitHub](https://github.com/luiiz2) · [LinkedIn](https://www.linkedin.com/in/luizartur20/)

Portfólio estático em português com apresentação, projetos filtráveis, formação, tecnologias e contato. O conteúdo e os links estão no HTML. A navegação, os filtros, a cópia do e-mail e o jogo usam JavaScript puro.

## Capturas

<p align="center">
  <img src="docs/images/apresentacao.png" alt="Tela inicial do portfólio no desktop" width="760">
</p>

<details>
<summary>Ver mais capturas (Projetos, Pegue o Pombo e Mobile)</summary>

<p align="center">
  <img src="docs/images/projetos.png" alt="Seção de projetos filtráveis" width="760">
</p>

<p align="center">
  <img src="docs/images/pegue-o-pombo.png" alt="Mini-game Pegue o Pombo integrado no portfólio" width="760">
</p>

<p align="center">
  <img src="docs/images/mobile.png" alt="Visualização completa em celular" width="260">
</p>

</details>

## Rodar localmente

Com Python 3 instalado, execute na raiz do repositório:

```sh
python -m http.server 3000 --bind 127.0.0.1
```

Abra [localhost:3000](http://localhost:3000). Use HTTP local ou HTTPS para carregar o conjunto externo de ícones SVG e permitir o acesso à área de transferência. Se o navegador bloquear a cópia, o endereço fica selecionado.

O site não precisa de instalação de pacotes, compilação ou variáveis de ambiente. Na Vercel, sirva a raiz do repositório como site estático. O arquivo [vercel.json](vercel.json) mantém os cabeçalhos, o cache e os caminhos alternativos `/portfolio` e `/portifolio`.

## Projetos

| Projeto | Categoria | Acesso |
| --- | --- | --- |
| Lab de Suporte | Web & PWA | [Aplicação](https://lab-suporte.vercel.app/) · [Código](https://github.com/luiiz2/lab-suporte) |
| Orbia | Desktop | [Código](https://github.com/luiiz2/orbia) |
| Paula Personalizados 3D | Web & PWA | [Site](https://paulapersonalizados3d.vercel.app/) · [Código](https://github.com/luiiz2/paula-personalizados-3d) |
| Agent Gateway | Automação | [Código](https://github.com/luiiz2/simulacao-hermes-agent) |

## Pegue o Pombo

O pequeno pássaro no rodapé abre a arena. Para ir direto ao jogo, acrescente `#pegue-o-pombo` à URL ao abrir a página. O tempo começa a contar ao selecionar **Jogar**.

- Use o botão principal do mouse ou toque na tela para capturar. A primeira revoada tem um pombo. A segunda e a terceira têm dois. A partir da quarta, há três. Capture todos em qualquer ordem antes de acabar o tempo.
- A partida começa com três vidas. Um erro custa uma vida e interrompe a sequência. Se o tempo acabar, a revoada incompleta custa uma vida, independentemente de quantos pombos sobraram.
- As primeiras três capturas valem 100 pontos cada. A cada três acertos consecutivos, o multiplicador das próximas capturas sobe um nível, até 5×. A precisão é a proporção de tentativas que acertaram o pombo. Fugas sem tentativa ficam fora do cálculo.
- O medidor abaixo do combo mostra o progresso até o próximo multiplicador. A fração ao lado da revoada indica quantos pombos já foram capturados nessa rodada. Os cachecóis identificam os pombos e todos valem a mesma pontuação.
- Use o botão de pausa ou Esc para pausar. Na pausa, Esc fecha o jogo. Sair da aba também pausa.
- Abra **Ajustar volume** para regular a música e os efeitos separadamente. O cronômetro fica parado enquanto o painel está aberto. O jogo guarda os níveis de volume e o estado dos botões de som neste navegador.
- A velocidade aumenta com o progresso. O relógio dá tempo extra às revoadas maiores. As rotas alternam entre arcos e voos em faixas separadas. Cada acerto desacelera os outros pombos por 220 ms sem parar o relógio. A mira aceita o corpo e as asas do SVG, com tolerância maior ao toque. O movimento usa o intervalo entre quadros de `requestAnimationFrame`. A preferência de redução de movimento desativa as partículas, a vibração e o movimento das asas.

No fim da partida, marque **Publicar apelido e pontos no ranking online** antes de salvar para competir no placar global. O servidor calcula os pontos a partir dos eventos da partida e mantém as 100 melhores pontuações, com um recorde por navegador. A revisão dos eventos valida as regras de pontuação e a duração mínima, mas não detecta toda forma de automação.

A aba **Local** guarda a melhor pontuação por nome em `pigeonPointsV2`. O recorde e o último nome usam `pigeonBestV2` e `pigeonNameV2`. A aba **Histórico** lê `pigeonLeaderboard` e `pigeonHighScore` sem alterar os dados anteriores. Esses placares continuam disponíveis sem conexão. Os dados locais são próprios de cada navegador e origem.

O endpoint [api/ranking.mjs](api/ranking.mjs) usa um Vercel Blob privado ligado ao projeto e a variável sensível `PIGEON_RANKING_SECRET` para assinar as partidas. Configure `PIGEON_RANKING_SCOPE=production` apenas no ambiente de produção para que as prévias usem um arquivo de teste distinto. O servidor estático local é suficiente para jogar e consultar os dados locais.

## Manutenção

- [index.html](index.html) contém o conteúdo, as categorias, o diálogo do jogo e os metadados de SEO, Open Graph e Twitter Card.
- [styles.css](styles.css) define a apresentação, os estados de interação, os tamanhos responsivos e a arena.
  A iluminação dos títulos é fixa. Os nomes das tecnologias aparecem sem sombra. O CSS varia a opacidade de 12 estrelas em ciclos independentes, pausa o efeito quando o jogo abre e respeita a preferência por movimento reduzido.
- [script.js](script.js) gerencia navegação, filtros, cópia, simulação, controles, áudio e ranking.
- [img](img/) contém a foto original, a mira, os ícones e o cenário ilustrado `telhados.webp`. A arte anterior em `cidade.webp` e o pombo original em `pombo.png` foram preservados. O novo personagem é um SVG em `index.html`. O jogo reutiliza o desenho da abertura e anima as partes em CSS. O retrato do herói usa `retrato.png` (recorte com fundo transparente e transição suave), enquanto `foto.jpg` preserva a foto completa em 800×800 para pré-visualizações Open Graph e Twitter Card. As estrelas de `ceu.svg` ficam atrás do conteúdo. A trilha instrumental [voo.mp3](voo.mp3) toca em loop durante a partida. Música e efeitos começam ligados e guardam preferências separadas no navegador. O áudio anterior foi preservado em [pegue-o-pombo.mp3](pegue-o-pombo.mp3).

Para adicionar um projeto, edite um artigo em `#projetos`. Use a categoria `web`, `desktop` ou `auto` em `data-category` e mantenha o identificador do título único. Ao trocar imagens com cache imutável, use um novo nome de arquivo.

## Conferência antes de publicar

1. Abra a página em desktop e celular. Confira os links internos, o menu, a ordem de Tab, o foco visível e o botão de copiar e-mail.
2. Verifique os filtros. O conjunto atual tem quatro projetos, dois de web, um de desktop e um de automação.
3. Teste o jogo com som e música, pause e retome. Quatro capturas consecutivas devem somar 500 pontos. Confira a precisão no fim da partida, salve o nome e recarregue a página para verificar o ranking e o histórico.
4. Confira o console, o carregamento dos arquivos locais e a ausência de rolagem horizontal.

## Licenças

Código sob [licença MIT](LICENSE). As fontes [Manrope](fonts/OFL.txt), [Lilita One](fonts/Lilita-OFL.txt) e [Silkscreen](fonts/Silkscreen-OFL.txt) são distribuídas sob a SIL Open Font License. Os ícones de interface do Lucide seguem as [licenças incluídas](img/lucide-LICENSE.txt).
