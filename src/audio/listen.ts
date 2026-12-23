// Speech recognition (Web Speech API, Hebrew). Works in Chrome, Edge and Safari on a real page;
// in a Claude artifact it needs the page's "speech" capability and the viewer's consent.
interface Recognition extends EventTarget {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number;
  start(): void; abort(): void;
  onstart: (() => void) | null; onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
}
const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;

/** refused: the microphone or the service said no. quiet: nothing was heard. */
export type ListenEnd = 'refused' | 'quiet';
export interface ListenOptions {
  /** keep listening until stop() */
  continuous?: boolean;
  onStart?(): void;
  /** Return true when the words were used: older words are then forgotten. */
  onHeard(alternatives: string[], isFinal: boolean): boolean;
  onEnd(why: ListenEnd): void;
}
let refused = false;
export const canListen = () => Ctor !== undefined && !refused;

/** Start listening. Call it from a tap. Returns a stop function. */
export function listen(opts: ListenOptions): () => void {
  let rec: Recognition | null = null, over = false, failures = 0, timer = 0;
  const stop = () => {
    over = true; clearTimeout(timer);
    const r = rec; rec = null;
    try { r?.abort(); } catch { /* never started */ }
  };
  const end = (why: ListenEnd) => { if (over) return; if (why === 'refused') refused = true; stop(); opts.onEnd(why); };
  const begin = () => {
    if (over) return;
    const r = rec = new Ctor!();
    r.lang = 'he-IL'; r.maxAlternatives = 5;
    r.continuous = r.interimResults = !!opts.continuous;
    r.onstart = () => { if (rec === r) opts.onStart?.(); };
    r.onresult = (e) => {
      if (rec !== r) return;
      failures = 0;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const alts = Array.from(e.results[i], (a) => a.transcript);
        if (!opts.onHeard(alts, e.results[i].isFinal)) continue;
        // used: start afresh, so these words cannot answer the next question too
        rec = null;
        try { r.abort(); } catch { /* already ending */ }
        if (opts.continuous) timer = window.setTimeout(begin, 120);
        return;
      }
    };
    r.onerror = (e) => {
      if (rec !== r || e.error === 'no-speech' || e.error === 'aborted') return;
      end('refused');
    };
    r.onend = () => {
      if (rec !== r) return;
      rec = null;
      if (!opts.continuous) end('quiet');
      else if (++failures > 8) end('refused');
      else timer = window.setTimeout(begin, 150 * failures);
    };
    try { r.start(); } catch { timer = window.setTimeout(() => end('refused')); }
  };
  begin();
  return stop;
}
