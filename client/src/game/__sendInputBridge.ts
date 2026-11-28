import { GameEngine } from './GameEngine';

let engineRef: GameEngine | null = null;

export function wireEngine(engine: GameEngine) {
  engineRef = engine;
}

(window as any).__sendInput = (tankId: string, input: { up: boolean; down: boolean; left: boolean; right: boolean; shoot: boolean }) => {
  // will be overwritten by network module after socket init
};

export { engineRef };
