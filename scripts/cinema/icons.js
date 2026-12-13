import { createElement, AudioLines, Clapperboard, Ghost, Play, Pause, X, Maximize, Minimize,
  Volume2, VolumeX, SkipBack, SkipForward, RotateCcw, List, ChevronLeft, ChevronRight,
  Route, BookOpen, ArrowLeft, Hand, Music, LayoutGrid } from 'lucide';

const names = {AudioLines, Clapperboard, Ghost, Play, Pause, X, Maximize, Minimize, Volume2, VolumeX,
  SkipBack, SkipForward, RotateCcw, List, ChevronLeft, ChevronRight, Route, BookOpen, ArrowLeft,
  Hand, Music, LayoutGrid};
const icons = {};
export function icon(name) {
  if (!icons[name]) {
    const el = createElement(names[name]);
    el.setAttribute('aria-hidden', 'true');
    if (['Play','Pause','SkipBack','SkipForward'].includes(name)) el.setAttribute('fill','currentColor');
    icons[name] = el.outerHTML;
  }
  return icons[name];
}

export const control = (op, glyph, label, extra='') =>
  `<button type="button" class="icon-btn" data-op="${op}" title="${label}" aria-label="${label}" ${extra}>${icon(glyph)}</button>`;
