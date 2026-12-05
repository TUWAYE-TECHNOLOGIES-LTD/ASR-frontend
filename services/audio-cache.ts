/** Pure owner-instance cache. Native file and account checks are supplied by its adapter. */
export type CachedAudio = { uri: string; visemes: { start: number; end: number; value: string }[] };
type Entry = { key: string; audio: CachedAudio; bytes: number; usedAt: number; createdAt: number };
type Options = {
  maxEntries: number; maxBytes: number; ttlMs: number;
  read: () => Promise<Entry[]>; write: (rows: Entry[]) => Promise<void>;
  size: (uri: string) => Promise<number>; remove: (uri: string) => Promise<void>;
  assertCurrent: () => void; now?: () => number;
};
export class AudioCache {
  private entries: Entry[] = [];
  private hydration: Promise<void> | null = null;
  private mutations: Promise<unknown> = Promise.resolve();
  private pending = new Map<string, { promise: Promise<CachedAudio>; controller: AbortController; consumers: number }>();
  private disposed = false;
  private active = 0;
  private waiters: (() => void)[] = [];
  private now: () => number;
  constructor(private options: Options) { this.now = options.now ?? Date.now; }
  private check() { if (this.disposed) throw new Error('Audio request cancelled'); this.options.assertCurrent(); }
  private mutate<T>(operation: () => Promise<T>): Promise<T> {
    const next = this.mutations.catch(() => undefined).then(operation);
    this.mutations = next;
    return next;
  }
  private hydrate() {
    if (!this.hydration) {
      const promise = this.mutate(async () => {
        this.check();
        const rows = await this.options.read();
        this.check();
        this.entries = [];
        for (const row of rows) {
          const bytes = await this.options.size(row.audio.uri);
          this.check();
          if (bytes > 0) this.entries.push({ ...row, bytes });
        }
        await this.prune();
      });
      this.hydration = promise;
      void promise.catch(() => { if (this.hydration === promise) this.hydration = null; });
    }
    return this.hydration;
  }
  private async prune() {
    this.check();
    this.entries.sort((a,b) => b.usedAt-a.usedAt);
    let bytes = 0;
    const keep: Entry[] = [];
    for (const row of this.entries) {
      if (this.now()-row.createdAt < this.options.ttlMs && keep.length < this.options.maxEntries &&
          bytes+row.bytes <= this.options.maxBytes) { keep.push(row); bytes += row.bytes; }
      else await this.options.remove(row.audio.uri);
    }
    this.check(); this.entries = keep;
    await this.options.write(keep);
  }
  private async generate(key: string, factory: (signal: AbortSignal) => Promise<CachedAudio>, controller: AbortController) {
    // At most two synthesis requests per cache owner. Waiting work can be cancelled.
    if (this.active >= 2) {
      if (this.waiters.length >= 6) throw new Error('Audio queue is busy. Please retry shortly.');
      await new Promise<void>(resolve => this.waiters.push(resolve));
    }
    else this.active++;
    let audio: CachedAudio | undefined;
    try {
      this.check();
      if (controller.signal.aborted) throw new Error('Audio request cancelled');
      audio = await factory(controller.signal);
      this.check();
      if (controller.signal.aborted) throw new Error('Audio request cancelled');
      const bytes = await this.options.size(audio.uri);
      this.check();
      if (bytes <= 0 || bytes > this.options.maxBytes) throw new Error('Generated audio exceeds cache limits or is unavailable');
      const result = audio;
      await this.mutate(async () => {
        this.check();
        this.entries = this.entries.filter(row => row.key !== key);
        this.entries.unshift({ key, audio:result, bytes, usedAt:this.now(), createdAt:this.now() });
        await this.prune();
      });
      return audio;
    } catch (error) {
      if (audio) await this.options.remove(audio.uri).catch(() => undefined);
      throw error;
    } finally { const next = this.waiters.shift(); if (next) next(); else this.active--; }
  }
  async get(key: string, factory: (signal: AbortSignal) => Promise<CachedAudio>, signal?: AbortSignal): Promise<CachedAudio> {
    this.check();
    if (signal?.aborted) throw new Error('Audio request cancelled');
    await this.hydrate();
    this.check();
    if (signal?.aborted) throw new Error('Audio request cancelled');
    const cached = await this.mutate(async () => {
      this.check();
      const row = this.entries.find(entry => entry.key === key);
      if (row && this.now()-row.createdAt < this.options.ttlMs && await this.options.size(row.audio.uri) > 0) {
        row.usedAt = this.now(); await this.options.write(this.entries); return row.audio;
      }
      if (row) { this.entries = this.entries.filter(entry => entry !== row); await this.options.remove(row.audio.uri); }
      return null;
    });
    if (cached) { this.check(); if (signal?.aborted) throw new Error('Audio request cancelled'); return cached; }
    let work = this.pending.get(key);
    if (!work || work.controller.signal.aborted) {
      const controller = new AbortController();
      const promise = this.generate(key,factory,controller);
      work = { controller, promise, consumers:0 };
      this.pending.set(key,work);
      const current = work;
      void promise.finally(() => { if (this.pending.get(key) === current) this.pending.delete(key); }).catch(() => undefined);
    }
    const current = work;
    current.consumers++;
    return new Promise<CachedAudio>((resolve,reject) => {
      let finished = false;
      const finish = () => {
        if (finished) return false;
        finished = true; signal?.removeEventListener('abort',abort); current.consumers--;
        if (!current.consumers) current.controller.abort();
        return true;
      };
      const abort = () => { if (finish()) reject(new Error('Audio request cancelled')); };
      signal?.addEventListener('abort',abort,{ once:true });
      if (signal?.aborted) { abort(); return; }
      current.promise.then(audio => { if (finish()) { try { this.check(); resolve(audio); } catch (error) { reject(error); } } },
        error => { if (finish()) reject(error); });
    });
  }
  dispose() { this.disposed = true; this.pending.forEach(work => work.controller.abort()); }
}
