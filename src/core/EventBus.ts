// Minimal typed event emitter used by the simulation to notify UI panels (memorial 17.3).

export class EventBus<E extends string = string> {
  private handlers = new Map<E, Set<(event: E, payload: unknown) => void>>();

  on(event: E, handler: (event: E, payload: unknown) => void): () => void {
    let set = this.handlers.get(event);
    if (!set) {
      set = new Set();
      this.handlers.set(event, set);
    }
    set.add(handler);
    return () => set.delete(handler);
  }

  emit(event: E, payload: unknown = null): void {
    const set = this.handlers.get(event);
    if (!set) return;
    for (const h of set) h(event, payload);
  }
}
