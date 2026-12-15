# Portfólio — Luiz Artur

Página pessoal interativa desenvolvida em **HTML5**, **CSS3** e **JavaScript (ES6+)** puro, hospedada na Vercel.

[![Deploy na Vercel](https://img.shields.io/badge/Deploy-luiz--artur.vercel.app-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://luiz-artur.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

**Site no ar:** [luiz-artur.vercel.app](https://luiz-artur.vercel.app)

## Funcionalidades

- **Interface dark com Glassmorphism:** layout responsivo para desktop e mobile com partículas interativas de fundo e efeito de digitação no cabeçalho.
- **Canvas de desenho livre:** permite desenhar diretamente na tela com persistência de traço e botão para limpar os riscos (`Limpar Tela`).
- **Easter egg "Pegue o Pombo":** mini-game construído com HTML5 Canvas e Web Audio API, contendo sistema de 3 vidas, aceleração progressiva contínua, controle de áudio e tabela local de recordes (`localStorage`).
- **Boas práticas de web:** cabeçalhos de segurança e cache configurados em `vercel.json`, metatags Open Graph / Twitter Card e atributos de acessibilidade (`aria-label`, navegação por teclado).

## Tecnologias

- **HTML5** semântico e metatags SEO / Open Graph
- **CSS3** (Flexbox, variáveis CSS, `backdrop-filter`, animações)
- **JavaScript (ES6+)** sem frameworks (Canvas API, Web Audio API, `localStorage`)
- **Vercel** para hospedagem estática com headers de segurança

## Como executar localmente

```bash
git clone https://github.com/luiiz2/Meu-Portifolio.git
cd Meu-Portifolio
python -m http.server 3000
```

Acesse `http://localhost:3000` no navegador.

## Estrutura do projeto

```text
Meu-Portifolio/
├── img/                # Foto de perfil, ícones e sprite do mini-game
├── index.html          # Estrutura principal e metatags
├── styles.css          # Estilos, responsividade e tema dark
├── script.js           # Partículas, efeito de digitação, desenho livre e mini-game
├── pegue-o-pombo.mp3   # Trilha sonora do mini-game
├── vercel.json         # Headers de segurança, cache e rewrites
├── LICENSE             # Licença MIT
└── README.md           # Documentação do projeto
```

## Licença

Distribuído sob a licença [MIT](LICENSE).
