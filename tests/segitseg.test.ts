// A rávezető segítség (SPEC 4.6) próbája: a segítség létező kérdésekhez tartozik, hallásnál nincs beküldés előtti lépcső,
// és a feladattal kimenő két lépcső (splitHints().hints) nem adja ki a megoldást: beírós feladatnál az elfogadott válasz
// nem szerepel benne (a *…* közötti angol szövegben sehol, a magyarban 4 betűtől), választós feladatnál a helyes betűjel és
// a helyes lehetőség szövege sem. Futtatás: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { splitHints } from '../supabase/functions/_shared/hints.ts';

const root = new URL('../', import.meta.url);
const read = (d: string, f: string) => JSON.parse(readFileSync(new URL(d + '/' + f, root), 'utf8'));
const norm = (s: string) => String(s).toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const has = (text: string, w: string) => new RegExp("(^|[^a-z0-9'áéíóöőúüű-])" + esc(norm(w)) + "(?![a-z0-9'áéíóöőúüű-])").test(norm(text));
const files = readdirSync(new URL('segitseg/', root)).filter((f) => /^20.*\.json$/.test(f));

test('a segítség létező kérdésekhez tartozik, és mindegyiknek van magyarázata', () => {
  assert.ok(files.length >= 2);
  for (const f of files) {
    const e = read('tartalom', f), g = read('segitseg', f);
    const tasks = new Map<string, any>(e.sections.flatMap((s: any) => s.tasks.map((t: any) => [t.id, { ...t, section: s.id }])));
    for (const [id, items] of Object.entries(g.tasks) as [string, Record<string, any>][]) {
      const t = tasks.get(id); assert.ok(t, id);
      for (const [n, h] of Object.entries(items)) {
        assert.ok(t.items.some((i: any) => !i.example && String(i.n) === n), id + '/' + n);
        assert.ok(h.explain && h.explain.trim(), id + '/' + n + ': nincs magyarázat');
        if (t.section === 'listening') assert.ok(!h.hint, id + '/' + n + ': hallásnál nincs beküldés előtti segítség');
      }
    }
  }
});

test('a feladattal kimenő két lépcső nem adja ki a megoldást', () => {
  let checked = 0;
  for (const f of files) {
    const e = read('tartalom', f), g = read('segitseg', f);
    for (const s of e.sections) for (const t of s.tasks) {
      if (!g.tasks[t.id]) continue;
      const { hints } = splitHints(g.tasks[t.id]);
      for (const [n, steps] of Object.entries(hints)) {
        const it = t.items.find((i: any) => String(i.n) === n), allow = new Set((g.tasks[t.id][n].allow || []).map(norm));
        const hint = steps.join(' \n '), en = (hint.match(/\*[^*]+\*/g) || []).join(' ');
        const words: string[] = [];
        if (t.kind === 'text') words.push(...(it.accept || []), ...(it.gaps || []).flat());
        if (t.kind === 'lines' && it.answer) words.push(it.answer, ...(it.alt || []));
        if (['bank', 'choice', 'multi'].includes(t.kind)) {
          const pool = (t.kind === 'bank' ? t.bank : it.options || t.options) || [];
          for (const k of [].concat(it.answer || [], it.alt || []) as string[]) {
            assert.ok(!new RegExp('(^|[^A-Za-z])' + k + '\\)|[„"]' + k + '[”"]').test(hint), `${t.id}/${n}: a helyes betűjel (${k}) a segítségben`);
            const txt = pool.find((o: any) => o.key === k)?.text; if (!txt) continue;
            if (norm(txt).split(' ').length >= 2) assert.ok(!norm(hint).includes(norm(txt).replace(/[.…]+$/, '')), `${t.id}/${n}: a helyes lehetőség szövege a segítségben`);
            else words.push(txt);
          }
        }
        for (const a of words) {
          const w = norm(a).replace(/[.…]+$/, '');
          if (!w || allow.has(w)) continue;
          assert.ok(!(has(en, w) || (w.length >= 4 && has(hint, w))), `${t.id}/${n}: a segítség kiadja a megoldást („${a}”)`);
        }
        checked++;
      }
    }
  }
  assert.ok(checked > 100);
});
