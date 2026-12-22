<div align="center">

# joaocronemberger.app

**Um link na bio que se comporta como cena de cinema.**

Página pessoal em que o avatar aponta, toca e abre cada link conforme a rolagem.

![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white) ![TanStack](https://img.shields.io/badge/TanStack-Start-FF4154) ![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

[**Ver o site**](https://joaocronemberger.app) · [Como funciona](#como-funciona) · [Estrutura](#estrutura) · [Rodar localmente](#rodar-localmente)

</div>

---

<table>
  <tr>
    <td width="76%"><img src="docs/screenshots/desktop.jpg" alt="Página de links no computador" /></td>
    <td width="24%"><img src="docs/screenshots/mobile.jpg" alt="Página de links no celular" /></td>
  </tr>
</table>

## Em movimento

<p align="center"><img src="docs/screenshots/demo.gif" alt="O avatar toca cada cartão conforme a rolagem" width="100%" /></p>

## Sobre

Uma alternativa autoral às páginas de links prontas. Em vez de uma lista de botões, a rolagem conduz uma cena filmada, sincronizada com os cartões.

> **In English:** a cinematic link-in-bio page. Scrolling drives a filmed scene in which the avatar points at and taps each link. Built with React 19 and TanStack Start.

## Como funciona

- **Vídeo sincronizado no computador:** cada link tem um trecho de gesto e um momento de brilho próprios.
- **Quadros em canvas no celular:** uma sequência WebP substitui o vídeo, porque o iOS avança vídeo de forma imprecisa e a animação saltava.
- **Camadas de profundidade:** recortes da mão e do cabelo passam na frente dos cartões e do nome.
- **Carregamento progressivo:** primeiro o quadro necessário, depois os demais, no máximo 8 por vez.
- **Temas claro e escuro:** cada um com sua própria filmagem, trocados só quando a nova está pronta.
- **Acessibilidade:** com movimento reduzido, a sequência completa não é carregada.

## Estrutura

| Caminho | Função |
| --- | --- |
| `src/routes/index.tsx` | Cena, sincronização e links |
| `src/styles.css` | Layout e temas |
| `public/media/` | Vídeos para computador |
| `public/media/frames/` | Sequências de quadros e recortes para celular |

## Rodar localmente

```bash
git clone https://github.com/joaocronemberger10/joaocronemberger.git
cd joaocronemberger
bun install
bun run dev
```

## Autor

**João Cronemberger**, engenheiro civil, pós-graduado em IA e Machine Learning e fundador da [StudioUIX](https://studiouix.com).

[Site](https://joaocronemberger.app) · [GitHub](https://github.com/joaocronemberger10) · [Instagram @joao_cronemberger](https://instagram.com/joao_cronemberger) · [Instagram @studiouix_](https://instagram.com/studiouix_) · [contato@studiouix.com](mailto:contato@studiouix.com)

## Licença

© 2026 João Cronemberger. Todos os direitos reservados. O código está público para fins de portfólio; uso, cópia ou redistribuição dependem de autorização.
