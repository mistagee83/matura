// A rávezető segítség (SPEC 4.6) szétválasztása: a két lépcső (hint) a beküldés előtt kimehet, mert nem tartalmazza a megoldást;
// a magyarázat (explain) kimondja, ezért csak a javítás után. A seed, a helyi próba-háttér és a próba is ezt használja.
export type Hints = Record<string, string[]>;
export type Explains = Record<string, string>;

export function splitHints(items: Record<string, { hint?: string[]; explain: string }>): { hints: Hints; explains: Explains } {
  const hints: Hints = {}, explains: Explains = {};
  for (const [n, h] of Object.entries(items)) {
    if (h.hint && h.hint.length) hints[n] = h.hint;
    if (h.explain) explains[n] = h.explain;
  }
  return { hints, explains };
}
