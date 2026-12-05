export type StopReason = 'manual' | 'limit' | 'interrupted' | 'discard';
/** One serialized native recording lifecycle, independent of React for deterministic tests. */
export class RecordingLifecycle {
  private active = false;
  private disposed = false;
  private revision = 0;
  private starting: Promise<void> | null = null;
  private stopping: Promise<string | null> | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  constructor(private adapter: {
    prepare: () => Promise<void>; record: (seconds: number) => void;
    stop: () => Promise<string | null>;
    isRecording?: () => boolean;
    changed: (recording: boolean, uri: string | null, reason?: StopReason) => void;
    failed: () => void;
  }, private limitMs: number) {}
  start(): Promise<void> {
    if (this.starting) return this.starting;
    if (this.disposed) return Promise.reject(new Error('Recorder is no longer available'));
    if (this.active) return Promise.resolve();
    const ticket = ++this.revision;
    const previousStop = this.stopping;
    const promise = (async () => {
      await previousStop;
      if (this.disposed || ticket !== this.revision) return;
      try { await this.adapter.prepare(); }
      catch (error) { await this.adapter.stop().catch(() => undefined); throw error; }
      if (this.disposed || ticket !== this.revision) { await this.adapter.stop(); return; }
      this.adapter.record(this.limitMs / 1000);
      this.active = true;
      this.adapter.changed(true,null);
      this.timer = setTimeout(() => { void this.stop('limit').catch(() => this.adapter.failed()); },this.limitMs);
    })();
    this.starting = promise;
    void promise.finally(() => { if (this.starting === promise) this.starting = null; }).catch(() => undefined);
    return promise;
  }
  stop(reason: StopReason = 'manual'): Promise<string | null> {
    this.revision++;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (this.stopping) return this.stopping;
    const start = this.starting;
    const promise = (async () => {
      await start?.catch(() => undefined);
      if (!this.active) return null;
      this.active = false;
      try {
        const uri = await this.adapter.stop();
        if (!this.disposed) this.adapter.changed(false,reason === 'manual' || reason === 'limit' ? uri : null,reason);
        return reason === 'discard' || reason === 'interrupted' ? null : uri;
      } catch (error) {
        this.active=this.adapter.isRecording?.() ?? false;
        if (!this.disposed) this.adapter.changed(this.active,null,reason);
        throw error;
      }
    })();
    this.stopping = promise;
    void promise.finally(() => { if (this.stopping === promise) this.stopping = null; }).catch(() => undefined);
    return promise;
  }
  dispose() { this.disposed = true; void this.stop('discard').catch(() => undefined); }
}
