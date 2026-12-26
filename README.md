# Machismo vs Feminismo

Placar de dois times para exibir na TV. Abra o [placar no GitHub Pages](https://ander-lou.github.io/dinamica-natal/) ou abra `index.html` no navegador.

## Abertura

Clique em **Começar dinâmica** para assistir à abertura de 1min30s com som. Ao final, o placar aparece automaticamente. Para rever a abertura, recarregue a página.

- **Espaço** pausa ou retoma a abertura. **F** alterna a tela cheia.
- **Esc** vai direto para o placar, inclusive na tela inicial. Se o navegador usar Esc para sair da tela cheia, pressione a tecla novamente.
- Mova o mouse ou toque na tela para mostrar os controles de pausa e **Pular abertura**.

Os pontos ficam salvos. Se você recarregar a página durante uma pergunta, o tempo restante é restaurado em pausa. Os atalhos de pontuação ficam bloqueados durante a abertura.

A animação em `animacao.js` acompanha o tempo da faixa de `assets/abertura/`. Em dispositivos com redução de movimento, as cenas passam como quadros estáticos. A fonte Barlow Condensed acompanha o site com a [licença SIL OFL](assets/abertura/OFL.txt).

## Placar

| Tecla | Ação |
| --- | --- |
| A | +1 ponto para o Time Machista |
| S | +3 pontos para o Time Machista |
| K | +1 ponto para o Time Feminista |
| L | +3 pontos para o Time Feminista |
| Espaço | Iniciar ou pausar o cronômetro |
| F | Alternar tela cheia |

O cronômetro começa em 60 segundos. O placar e o cronômetro são guardados no navegador.

A celebração de +3 dura seis segundos e sorteia um áudio da equipe. Os trechos usados pelo site ficam em `assets/audio/`. **Esc** pula a celebração e interrompe o áudio.

O aviso de mensagem chega quando o time atinge ou passa de 10, 20 ou 30 pontos. Em jogadas de +3, o aviso vem depois da celebração. A mensagem só é revelada ao clicar no botão do aviso. Os botões em **Mensagens especiais** permitem reabrir os marcos liberados.

As mídias das mensagens ficam em `assets/marcos/`. Cada foto de uma mensagem em áudio acompanha o player e a forma de onda calculada a partir da faixa.
