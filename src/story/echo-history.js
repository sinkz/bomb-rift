// The latest few attempts are easy to inspect. Archive older ones in fixed
// triples (stage in base 36, cause, dye), so even 10,000 deaths take ~30 KB.
// These indexes are part of the save format. Only append new values.
const KEPT = 8;
const dyes = ['ember','jade','polar','rose','royal'];
const kinds = ['lost','boss','champion','solo','bomba','chao','horde','zero'];
const trace = ({stage, cause, outfit}={}) => ({
  stage: Number.isInteger(stage) && stage>=1 && stage<=20 ? stage : 0,
  cause: kinds.includes(cause) ? cause : 'lost',
  outfit: dyes.includes(outfit) ? outfit : 'ember',
});

function remember(history,entry) {
  history.recent.push(entry);
  if (history.recent.length<=KEPT) return;
  const {stage,cause,outfit}=history.recent.shift();
  history.archive=(history.archive || '')+stage.toString(36)+kinds.indexOf(cause)+dyes.indexOf(outfit);
}

export function restoreEchoes(data, rivals, defeats) {
  // Older saves can prove losses to named opponents only. A run count
  // includes victories and abandoned sessions, so don't infer deaths from it.
  const known = rivals.reduce((sum,r)=>sum+r.losses, defeats);
  const total = Math.max(known, Number.isSafeInteger(data?.total) && data.total>0
    ? Math.min(data.total, 0x7fffffff) : 0);
  const history={total,recent:[]};
  if (!total) return history;
  const recent=Array.isArray(data?.recent) ? data.recent.slice(-total) : [];
  const room=3*(total-recent.length);
  if (room && typeof data?.archive==='string' && data.archive.length && data.archive.length%3===0) {
    history.archive=data.archive.slice(-room).replace(/[^0-9a-k]/g,'0');
  }
  for (const item of recent) remember(history,trace(item??{}));
  return history;
}

export function addEcho(history, stage, source, move, outfit) {
  const cause = source==='bomba' ? 'bomba' : stage>18 ? 'zero'
    : move==='solo' && source==='boss' ? 'solo' : kinds.includes(source) ? source : 'horde';
  history.total++;
  remember(history,trace({stage,cause,outfit}));
}

// Decode just the visitor coming on stage. Unknown legacy losses precede
// the archive and get a generic memory instead of a made-up cause.
export function echoAt(history, number) {
  const index = history.recent.length - (history.total-number) - 1;
  if (index>=0) return {number,...history.recent[index]};
  const archive=history.archive || '';
  const at=archive.length+3*index;
  if (at<0) return {number,...trace()};
  return {number,...trace({
    stage:parseInt(archive[at],36),cause:kinds[archive[at+1]],outfit:dyes[archive[at+2]],
  })};
}
