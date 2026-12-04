import { z } from 'zod';

export const ALLOWED_AUDIENCES = [
  'Primary School Students (Ages 7-10)',
  'Middle School Students (Ages 11-14)',
  'Parents & Families',
  'Teachers & Classrooms',
  'Young Athletes & Explorers',
] as const;

export const ALLOWED_STYLES = ['fun', 'colourful', 'modern', 'sporty', 'friendly'] as const;

export const improvePromptSchema = z.object({
  originalPrompt: z.string().trim().min(5, 'Please write at least 5 characters for your prompt.').max(500),
  productName: z.string().trim().min(2).max(80),
  productDescription: z.string().trim().max(260).optional().default(''),
  audience: z.string().trim().min(2).max(80),
  style: z.enum(ALLOWED_STYLES),
  preferDemo: z.boolean().optional(),
});

export const generateTextSchema = z.object({
  productId: z.string().trim().min(1).max(60),
  productName: z.string().trim().min(2).max(80),
  productDescription: z.string().trim().min(4).max(300),
  audience: z.string().trim().min(2).max(80),
  style: z.enum(ALLOWED_STYLES),
  prompt: z.string().trim().min(5).max(800),
  preferDemo: z.boolean().optional(),
});

export const generateImageSchema = z.object({
  productId: z.string().trim().min(1).max(60),
  productName: z.string().trim().min(2).max(80),
  headline: z.string().trim().max(100).optional(),
  prompt: z.string().trim().min(5).max(800),
  style: z.enum(ALLOWED_STYLES).optional().default('colourful'),
  preferDemo: z.boolean().optional(),
});

export const generateAudioSchema = z.object({
  script: z.string().trim().min(8, 'Please enter a short script (at least 8 characters).').max(600),
  voiceId: z.string().trim().min(1).max(40),
  language: z.string().trim().min(2).max(30).default('en-US'),
  style: z.enum(ALLOWED_STYLES).optional().default('friendly'),
  preferDemo: z.boolean().optional(),
});

export const createVideoSchema = z.object({
  productId: z.string().trim().min(1).max(60),
  posterAssetId: z.string().trim().optional(),
  audioAssetId: z.string().trim().optional(),
  headline: z.string().trim().min(2).max(90),
  caption: z.string().trim().min(2).max(160),
  style: z.enum(ALLOWED_STYLES).optional().default('colourful'),
  durationSeconds: z.number().min(8).max(15).optional().default(12),
});

export const saveCampaignSchema = z.object({
  productId: z.string().trim().min(1).max(60),
  productName: z.string().trim().min(2).max(80),
  productDescription: z.string().trim().min(4).max(300),
  audience: z.string().trim().min(2).max(80),
  style: z.enum(ALLOWED_STYLES),
  originalPrompt: z.string().trim().max(800),
  improvedPrompt: z.string().trim().max(1000).optional().default(''),
  headline: z.string().trim().max(120).optional().default(''),
  slogan: z.string().trim().max(160).optional().default(''),
  caption: z.string().trim().max(300).optional().default(''),
  description: z.string().trim().max(500).optional().default(''),
  script: z.string().trim().max(700).optional().default(''),
  posterAssetId: z.string().trim().optional(),
  audioAssetId: z.string().trim().optional(),
  videoAssetId: z.string().trim().optional(),
});
