// Special faces on the Mutant dice. Keep the printed number beside the symbol.
export function dieFace(value, kind) {
  let symbol;
  if (value === 6) symbol = '☢︎';
  else if (value === 1 && kind === 'base') symbol = '☣︎';
  else if (value === 1 && kind === 'gear') {
    // Broken equipment. The jagged gap separates the two fragments.
    symbol = '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="currentColor"><path d="m3 3 8 2 3-2-3 7 2 1-5 7 1-6-5 1zM16 5l5-1-2 8 2 7-6-1-4 3 5-9-2-1z"/></svg>';
  } else return String(value);
  return `<span class="die-face" role="img" aria-label="${value}"><span aria-hidden="true">${symbol}</span><small aria-hidden="true">${value}</small></span>`;
}
