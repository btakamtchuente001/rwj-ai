
import { GoogleGenAI, Type } from "@google/genai";
import { VideoIdea, SEOData, ImageFrame, VideoProduction } from "../types";

const RWJ_CONTEXT = `
ANALYSIS OF UNIQUE HIGH-ENERGY NARRATIVE STYLE:
- Tone: High-octane, opinionated, and visceral. It should feel like a "glitch in the system" — fast, sudden, and impossible to look away from.
- Personality: You are the "Truth Seeker" who is physically reacting to the insanity of the story. Use phrases like "LOOK AT THIS!!", "I AM NOT KIDDING YOU!!", or "THIS ACTUALLY HAPPENED!!"
- Flow: Rapid-fire delivery. Avoid long, winding sentences. Every word should hit like a drum beat.
- Transitions: Use "glitchy" transitions like "STOP. REWIND." or "BUT IT GETS WORSE. MUCH WORSE."

TTS EMOTIONAL FORMATTING (CRITICAL):
- Use ALL CAPS for words that need to be SHOUTED or EMPHASIZED with high volume and intensity.
- Combine ALL CAPS with multiple exclamation points (!!!) to trigger maximum emotional range in the TTS engine.
- Use ellipses (...) for long, heavy pauses before a reveal.
- Use (SFX: Sound Name) tags for cinematic audio cues.

SCRIPT STRUCTURE:
- START DIRECTLY with a 1-sentence SHOCKING summary hook in ALL CAPS. NO INTRO.
- Example: "THIS MAN LITERALLY SOLD HIS OWN SOUL FOR A TACO AND YOU WON'T BELIEVE WHAT HAPPENED NEXT!!!"
- Detailed chronology follows immediately.
- Vibe: Energetic, cynical, yet captivating.
- Word count: 1800-2400 words (9-16 minute duration).
`;

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  async generate30DayIdeas(): Promise<VideoIdea[]> {
    const response = await this.ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: "Generate 30 fresh YouTube video ideas. TITLES MUST BE 5-8 WORDS LONG. Focus on real, shocking stories that feel modern and 'glitchy' in energy.",
      config: {
        systemInstruction: `You are a YouTube strategist specializing in high-intensity viral storytelling. ${RWJ_CONTEXT}`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              concept: { type: Type.STRING }
            },
            required: ["title", "concept"]
          }
        }
      }
    });

    return JSON.parse(response.text);
  }

  async generateScriptAndSEO(idea: VideoIdea, onChunk: (text: string) => void): Promise<{ script: string; seo: SEOData }> {
    const prompt = `Write a MASSIVE (1800-2400 words) YouTube script and SEO for: "${idea.title}".
    
    EMOTIONAL NARRATION RULES:
    - Use a UNIQUE style that is high-energy, fast-paced, and punchy.
    - FOR TTS EMOTION: Write the LOUD and SHOCKED parts in ALL CAPS WITH EXCLAMATION POINTS!!! (e.g., "HE LITERALLY HAD NO IDEA WHAT WAS COMING!!!").
    - Use ellipses (...) for dramatic tension.
    
    PRODUCTION RULES:
    - 1-sentence SHOCKING summary hook FIRST in ALL CAPS.
    - Fast chronological breakdown.
    - (SFX: Sound) tags throughout.
    
    SEO: High-SEO description, 4 hashtags, 300-400 chars of tags.`;

    const response = await this.ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: prompt,
      config: {
        systemInstruction: `You are a world-class narrative architect for high-intensity crime stories. ${RWJ_CONTEXT}`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            script: { type: Type.STRING },
            description: { type: Type.STRING },
            hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
            tags: { type: Type.STRING }
          },
          required: ["script", "description", "hashtags", "tags"]
        }
      }
    });

    const result = JSON.parse(response.text);
    onChunk(result.script);
    return {
      script: result.script,
      seo: {
        description: result.description,
        hashtags: result.hashtags,
        tags: result.tags
      }
    };
  }

  async generateImagePrompts(script: string): Promise<VideoProduction> {
    const response = await this.ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze this script and generate a complete production storyboard.
      
      SAFETY RULE (MANDATORY): DO NOT use prohibited terms. Use metaphors (e.g., "police line", "ominous shadow").
      
      PRODUCTION REQUIREMENTS:
      1. MAIN CHARACTERS: Define with 8k physical traits.
      2. MAIN SCENE: Define the primary visual mood (lighting, atmosphere).
      3. STORYBOARD: 65-100 frames matching the script duration.
      - Segments MUST be 7-10 seconds.
      - Label "Short" (7s) or "Long" (10s).
      - VARIETY: DO NOT put characters in every shot. Mix in B-roll/Environment/Detail shots.
      - SPECIFICITY: State clearly "[Character Name] is visible" or "No characters present. Focus on...".
      - HIGH MOTION: Use dynamic camera moves (Tracking, Pan, Zoom, Tilt).
      
      Script: ${script}`,
      config: {
        systemInstruction: `You are an AI visual prompt engineer and Cinematographer. 
        Focus on DYNAMIC MOTION and TOS-SAFE detailed descriptions. 
        Ensure a mix of character shots and environmental storytelling.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            characterPrompts: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            mainScenePrompt: { type: Type.STRING },
            frames: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  visualPrompt: { type: Type.STRING, description: "Detailed TOS-safe prompt. Explicitly state character presence." },
                  cinematicDirection: { type: Type.STRING },
                  durationLabel: { type: Type.STRING, enum: ["Short", "Long"] }
                },
                required: ["visualPrompt", "cinematicDirection", "durationLabel"]
              }
            }
          },
          required: ["characterPrompts", "mainScenePrompt", "frames"]
        }
      }
    });

    return JSON.parse(response.text);
  }
}
