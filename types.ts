export interface Message {
  role: 'user' | 'model';
  text: string;
}

export enum AspectRatio {
  LANDSCAPE = '16:9',
  PORTRAIT = '9:16',
}

export interface VeoGenerationState {
  status: 'idle' | 'generating' | 'polling' | 'completed' | 'error';
  videoUri?: string;
  error?: string;
}

// Augment the global AIStudio interface to include required methods.
// This merges with any existing AIStudio definition found in the environment.
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
}
