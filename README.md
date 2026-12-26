# Luiz Artur · Portfólio

[Site de produção](https://luiz-artur.vercel.app/) · [GitHub](https://github.com/luiiz2) · [LinkedIn](https://www.linkedin.com/in/luizartur20/)

Portfólio estático em português com apresentação, projetos filtráveis, formação, tecnologias e contato. O conteúdo e os links estão no HTML. A navegação, os filtros, a cópia do e-mail e o jogo usam JavaScript puro.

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

O pequeno pássaro no rodapé abre a arena. A contagem começa em **Iniciar partida**.

- Clique ou toque no pombo. Pelo teclado, mova a mira com as setas ou WASD e capture com Espaço ou Enter.
- A partida começa com três vidas. Errar ou deixar o tempo esgotar custa uma vida e interrompe a sequência.
- As primeiras três capturas valem 100 pontos cada. A cada três acertos consecutivos, o multiplicador das próximas capturas sobe um nível, até 5×. A precisão é a proporção de tentativas que acertaram o pombo. Fugas sem tentativa ficam fora do cálculo.
- Esc pausa a partida e, na pausa, fecha o jogo. Sair da aba também pausa. Efeitos sintetizados com Web Audio e música têm controles independentes.
- A velocidade e o tempo de captura variam com o progresso. O movimento usa o intervalo entre quadros de `requestAnimationFrame`. A preferência de redução de movimento desativa as partículas, a vibração e o movimento das asas.

O ranking guarda a melhor pontuação por nome em `pigeonPointsV2`. O recorde e o último nome usam `pigeonBestV2` e `pigeonNameV2`. A aba **Histórico** lê `pigeonLeaderboard` e `pigeonHighScore` sem alterar os dados anteriores. Os dados são locais a cada navegador e origem. Um preview da Vercel não compartilha o histórico do domínio de produção.

## Manutenção

- [index.html](index.html) contém o conteúdo, as categorias, o diálogo do jogo e os metadados de SEO, Open Graph e Twitter Card.
- [styles.css](styles.css) define a apresentação, os estados de interação, os tamanhos responsivos e a arena.
- [script.js](script.js) gerencia navegação, filtros, cópia, simulação, controles, áudio e ranking.
- [img](img/) contém o retrato, o pombo, os vetores e a renderização original de Saturno. A trilha [pegue-o-pombo.mp3](pegue-o-pombo.mp3) é carregada sob demanda.

Para adicionar um projeto, edite um artigo em `#projetos`. Use a categoria `web`, `desktop` ou `auto` em `data-category` e mantenha o identificador do título único. Ao trocar imagens com cache imutável, use um novo nome de arquivo.

## Conferência antes de publicar

1. Abra a página em desktop e celular. Confira os links internos, o menu, a ordem de Tab, o foco visível e o botão de copiar e-mail.
2. Verifique os filtros. O conjunto atual tem quatro projetos, dois de web, um de desktop e um de automação.
3. Teste o jogo com som e música, pause e retome. Quatro capturas consecutivas devem somar 500 pontos. Confira a precisão no fim da partida, salve o nome e recarregue a página para verificar o ranking e o histórico.
4. Confira o console, o carregamento dos arquivos locais e a ausência de rolagem horizontal.

## Licenças

Código sob [licença MIT](LICENSE). A fonte Manrope é distribuída sob a [SIL Open Font License](fonts/OFL.txt). Os ícones de interface do Lucide seguem as [licenças incluídas](img/lucide-LICENSE.txt).
