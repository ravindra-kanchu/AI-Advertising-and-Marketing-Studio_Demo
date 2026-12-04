import { ThinkingLevel, Type } from '@google/genai';
import { getGeminiClient, hasGeminiApiKey } from '../core/geminiClient.ts';
import { SCHOOL_SAFE_SYSTEM_GUARDRAIL } from '../utils/safety.ts';
import type {
  MarketingTextInput,
  MarketingTextResult,
  PromptImproveInput,
  PromptImproveResult,
  TextProvider,
} from './base.ts';

const STYLE_DETAILS: Record<string, { visual: string; mood: string; background: string }> = {
  fun: {
    visual: 'playful illustrations, bouncy typography, and cheerful stickers',
    mood: 'joyful, energetic, and welcoming',
    background: 'a sunny schoolyard or bright playroom scene',
  },
  colourful: {
    visual: 'vivid primary colors, crisp lighting, and vibrant poster framing',
    mood: 'bright, uplifting, and eye-catching',
    background: 'a colorful classroom desk bathed in warm morning sunlight',
  },
  modern: {
    visual: 'clean geometric shapes, balanced whitespace, and studio spotlighting',
    mood: 'confident, crisp, and imaginative',
    background: 'a sleek minimal studio backdrop with soft pastel highlights',
  },
  sporty: {
    visual: 'dynamic action lines, bold angled framing, and outdoor daylight',
    mood: 'active, fresh, and unstoppable',
    background: 'a bright school track and grassy playground field',
  },
  friendly: {
    visual: 'warm natural tones, soft shadows, and inviting storybook framing',
    mood: 'kind, cozy, and helpful',
    background: 'a cozy reading nook beside a sunlit classroom window',
  },
};

export class DemoTextProvider implements TextProvider {
  readonly name = 'demo-text-studio';

  async improvePrompt(input: PromptImproveInput): Promise<PromptImproveResult> {
    const styleInfo = STYLE_DETAILS[input.style] ?? STYLE_DETAILS.colourful;
    const cleanedOriginal = input.originalPrompt.trim().replace(/[.!?]+$/, '');

    const improvedPrompt =
      `${cleanedOriginal}. Feature ${input.productName} as the clear hero in the center, ` +
      `designed for ${input.audience}, using a ${input.style} advertising look with ${styleInfo.visual}. ` +
      `Place it in ${styleInfo.background} so the mood feels ${styleInfo.mood} and easy to read.`;

    return {
      improvedPrompt,
      explanation:
        `Preserved your original idea for ${input.productName}, then added clear details about the ` +
        `audience (${input.audience}), ${input.style} visual style, lighting, and background setting.`,
      suggestions: {
        subject: `${input.productName} centered clearly as the main focus`,
        style: `${input.style} poster design with ${styleInfo.visual}`,
        audience: input.audience,
        background: styleInfo.background,
        mood: styleInfo.mood,
      },
      mode: 'demo',
      provider: this.name,
    };
  }

  async generateMarketingText(input: MarketingTextInput): Promise<MarketingTextResult> {
    const styleTag = input.style.charAt(0).toUpperCase() + input.style.slice(1);
    const shortDesc = input.productDescription.trim();

    return {
      headline: `Meet ${input.productName}!`,
      slogan: `${input.productName}: Built for ${input.style} school adventures.`,
      caption: `Ready for every class, game, and big idea with ${input.productName} — made especially for ${input.audience}!`,
      description: `${shortDesc} Styled in a ${styleTag.toLowerCase()} theme so ${input.audience.toLowerCase()} enjoy every moment.`,
      script:
        `Hey explorers! Have you seen the ${input.productName}? ` +
        `${shortDesc} Whether you are heading to class or playing with friends, ` +
        `${input.productName} keeps every day ${input.style} and bright. Try ${input.productName} today!`,
      mode: 'demo',
      provider: this.name,
    };
  }
}

async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

export class GeminiTextProvider implements TextProvider {
  readonly name: string;
  private readonly model: string;

  constructor(model = 'gemini-4-hydrogen') {
    this.model = model;
    this.name = `gemini:${model}`;
  }

  async improvePrompt(input: PromptImproveInput): Promise<PromptImproveResult> {
    if (!hasGeminiApiKey()) {
      throw new Error('GEMINI_API_KEY is missing. Set GEMINI_API_KEY on the server or switch DEMO_MODE=true.');
    }

    const ai = getGeminiClient();
    const prompt = [
      `Help a school student improve their advertising prompt while keeping their exact original product and idea intact.`,
      `Product: ${input.productName}`,
      `Product description: ${input.productDescription || 'Fictional student product'}`,
      `Target audience: ${input.audience}`,
      `Requested style: ${input.style}`,
      `Student's rough prompt: "${input.originalPrompt}"`,
      `Return JSON with improvedPrompt (2-3 clear sentences), explanation (1-2 simple sentences for a child), and suggestions (subject, style, audience, background, mood).`,
    ].join('\n');

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: this.model,
        contents: prompt,
        config: {
          systemInstruction: SCHOOL_SAFE_SYSTEM_GUARDRAIL,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              improvedPrompt: { type: Type.STRING },
              explanation: { type: Type.STRING },
              suggestions: {
                type: Type.OBJECT,
                properties: {
                  subject: { type: Type.STRING },
                  style: { type: Type.STRING },
                  audience: { type: Type.STRING },
                  background: { type: Type.STRING },
                  mood: { type: Type.STRING },
                },
                required: ['subject', 'style', 'audience', 'background', 'mood'],
              },
            },
            required: ['improvedPrompt', 'explanation', 'suggestions'],
          },
        },
      }),
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as Omit<PromptImproveResult, 'mode' | 'provider'>;
    return {
      ...parsed,
      mode: 'ai',
      provider: this.name,
    };
  }

  async generateMarketingText(input: MarketingTextInput): Promise<MarketingTextResult> {
    if (!hasGeminiApiKey()) {
      throw new Error('GEMINI_API_KEY is missing. Set GEMINI_API_KEY on the server or switch DEMO_MODE=true.');
    }

    const ai = getGeminiClient();
    const prompt = [
      `Write child-friendly, upbeat marketing copy for a school student's fictional product campaign.`,
      `Product: ${input.productName}`,
      `Description: ${input.productDescription}`,
      `Audience: ${input.audience}`,
      `Style: ${input.style}`,
      `Creative prompt: ${input.prompt}`,
      `Keep the promotional script 25-40 words so it fits a 10-15 second voiceover. Avoid deceptive or medical claims.`,
    ].join('\n');

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: this.model,
        contents: prompt,
        config: {
          systemInstruction: SCHOOL_SAFE_SYSTEM_GUARDRAIL,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              slogan: { type: Type.STRING },
              caption: { type: Type.STRING },
              description: { type: Type.STRING },
              script: { type: Type.STRING },
            },
            required: ['headline', 'slogan', 'caption', 'description', 'script'],
          },
        },
      }),
    );

    const parsed = JSON.parse((response.text ?? '{}').trim()) as Omit<MarketingTextResult, 'mode' | 'provider'>;
    return {
      ...parsed,
      mode: 'ai',
      provider: this.name,
    };
  }
}
