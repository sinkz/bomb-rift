import { pixelIcon } from './pixel-art.js';

export const LESSONS = [
  ['Bomb', 'Abra caminho', 'As chamas seguem em cruz, quebram caixas e acendem outras bombas. Refugie-se atrás de uma pedra ou vire a esquina. Suas bombas também ferem você.'],
  ['Gem', 'Monte sua dupla', 'Cristais dão experiência e pagam a forja. As cartas mostram quais poderes combinam. A partir do nível 2, o primeiro novo sorteio da fase é grátis.'],
  ['Zap', 'Esquive no último instante', 'Cruze uma marca de dano nos 0,45 s finais com uma esquiva para recuperar a esquiva e ganhar um escudo. Mire em uma saída livre de paredes.'],
  ['Shield', 'Use o frenesi a seu favor', 'Ao começar, você ganha escudo e recupera a esquiva e o selo equipado. A esquiva recarrega em dobro. Atraia a horda para as marcas e saia antes do impacto.'],
  ['Skull', 'Leia o guardião', 'Após dois minutos de horda, vença o campeão na primeira fase de cada mundo. Na segunda, reduza a vida do guardião a 30%. Na terceira, quebre as âncoras e ataque enquanto ele estiver atordoado.'],
  ['Bomb', 'Interrompa o salto', 'Plante uma bomba no alvo dourado e saia pela diagonal. Se ela ainda estiver acesa na queda, o golpe falha. Sua esquiva volta e o alvo recebe 50% a mais de dano por 2 s.'],
  ['Volume2', 'Devolva o som', 'Duas ondas saem do guardião. As outras duas miram sua posição. Cruze duas ondas diferentes com esquivas perfeitas para cortar o solo. O chefe recebe 50% a mais de dano por 2 s.'],
  ['Wind', 'Olhe para as bordas', 'No duelo, as rachaduras avisam quais partes da ilha podem cair. Procure o centro. O chão se mantém sob seus pés e os objetos continuam acessíveis.'],
  ['Trophy', 'Volte mais forte', 'Resgate baús de ranque e contratos no Refúgio. Aprenda os três talentos de um ramo para reduzir a recarga de seus selos em 20%. Equipe um selo antes da próxima fase.'],
];

export const COMMANDS = [
  ['WASD / ↑←↓→', 'Mover'], ['Espaço', 'Bomba'], ['Shift', 'Esquiva'],
  ['Q', 'Selo'], ['E', 'Forjar'], ['B', 'Build'], ['1 · 2 · 3', 'Escolher'],
  ['R', 'Sortear'], ['Esc', 'Pausa'],
];

export function guideMarkup() {
  return `<span class="eyebrow orange">Como jogar</span>
    <h2 id="modal-title">Da primeira faísca ao duelo</h2>
    <div class="field-controls">${COMMANDS.map(([key,action])=>`<span><kbd>${key}</kbd> ${action}</span>`).join('')}</div>
    <div class="field-lessons">${LESSONS.map(([icon,title,body])=>`<section>${pixelIcon(icon)}<h3>${title}</h3><p>${body}</p></section>`).join('')}</div>
    <p class="field-save">Seu legado fica neste navegador. Recarregar encerra a expedição atual.</p>
    <button class="primary-button full-width" data-action="close-modal">Tudo pronto ${pixelIcon('ArrowRight')}</button>`;
}
