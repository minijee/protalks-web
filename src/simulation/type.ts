export interface EmailSimulationTopic {
  id: number;
  title: string;
  description: string;
  recipient: string;
  reference?: string;
  deadline?: string;
}

export type RouletteStatus = "idle" | "spinning" | "selected";
