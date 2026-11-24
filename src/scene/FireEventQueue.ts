import type { EngineEvent } from "../engine/index";

export type FireVisualEvent = Extract<
  EngineEvent,
  { type: "fireStarted" | "shotResolved" | "pieceDestroyed" }
>;

/** One-shot engine events are consumed by the render loop, never reconciled into React state. */
export class FireEventQueue {
  private readonly events: FireVisualEvent[] = [];

  public push(event: EngineEvent): void {
    if (event.type === "fireStarted" || event.type === "shotResolved" || event.type === "pieceDestroyed") {
      this.events.push(event);
      if (this.events.length > 64) this.events.shift();
    }
  }

  public drain(consume: (event: FireVisualEvent) => void): void {
    while (this.events.length > 0) {
      const event = this.events.shift();
      if (event !== undefined) consume(event);
    }
  }
}
