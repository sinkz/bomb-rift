import { nyxara } from './tide.js';
import { morthos } from './chime.js';
import { vulkar } from './riot.js';
import { briarok } from './garden.js';
import { fulgra } from './volt.js';
import { nivor } from './aurora.js';
export function makeFigure(i){
  return [morthos,vulkar,nyxara,briarok,fulgra,nivor][i]();
}
