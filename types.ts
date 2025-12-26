
export interface SEOData {
  description: string;
  hashtags: string[];
  tags: string;
}

export interface ImageFrame {
  visualPrompt: string;
  cinematicDirection: string;
  durationLabel: 'Short' | 'Long'; // Short = max 7s, Long = max 10s
}

export interface VideoProduction {
  characterPrompts: string[];
  mainScenePrompt: string;
  frames: ImageFrame[];
}

export interface VideoIdea {
  title: string;
  concept: string;
}

export interface AppState {
  step: 'setup' | 'ideas' | 'script' | 'images';
  selectedIdea: VideoIdea | null;
  ideas: VideoIdea[];
  completedIdeas: string[];
  script: string;
  seo: SEOData | null;
  production: VideoProduction | null;
  isLoading: boolean;
  loadingMessage: string;
  error: string | null;
}

export enum AppStep {
  SETUP = 'setup',
  IDEAS = 'ideas',
  SCRIPT = 'script',
  IMAGES = 'images'
}
