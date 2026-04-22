import Anthropic from '@anthropic-ai/sdk';
import logger from '../config/logger';
import { ICertification } from '../models/Certification';

// TODO: Replace with proper embedding model for production vector search.
// Recommended options:
//   - OpenAI text-embedding-3-small (1536 dims, cheap, excellent quality)
//   - Google text-embedding-004 (768 dims)
//   - Cohere embed-english-v3.0 (1024 dims)
// Current implementation uses Claude to generate semantic feature vectors,
// which is creative but not ideal for high-scale production use.

let anthropicClient: Anthropic | null = null;

function getClient(): Anthropic {
  if (!anthropicClient) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY environment variable is not set');
    }
    anthropicClient = new Anthropic({ apiKey });
  }
  return anthropicClient;
}

export interface LearningPathItem {
  certificationId: string;
  title: string;
  provider: string;
  level: string;
  reason: string;
  order: number;
  estimatedWeeks: number;
}

export interface LearningPathResponse {
  goal: string;
  totalWeeks: number;
  path: LearningPathItem[];
  summary: string;
  tips: string[];
}

export interface RecommendationItem {
  certificationId: string;
  title: string;
  provider: string;
  level: string;
  reason: string;
  matchScore: number;
}

export interface RecommendationResponse {
  recommendations: RecommendationItem[];
  reasoning: string;
}

/**
 * Generate a semantic embedding vector for the given text.
 * Uses Claude to produce a 100-dimensional semantic feature array.
 * NOTE: For production, replace with a dedicated embedding model.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const client = getClient();

  const cleanedText = text.replace(/\s+/g, ' ').trim().slice(0, 2000);

  try {
    const response = await client.messages.create({
      model: 'claude-haiku-4-5',
      max_tokens: 512,
      messages: [
        {
          role: 'user',
          content: `You are a semantic embedding system for AI/ML educational content.
Analyze the following text and represent it as a 100-element JSON array of float values between -1.0 and 1.0.
Each dimension represents a semantic feature of the content (topics, difficulty, concepts, tools, etc.).
Be consistent: similar texts should produce similar vectors, different texts should produce different vectors.

Text to encode: "${cleanedText}"

Respond with ONLY a valid JSON array of exactly 100 floats, nothing else.
Example format: [0.23, -0.45, 0.12, ...]`,
        },
      ],
    });

    const content = response.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    const rawText = content.text.trim();
    const arrayMatch = rawText.match(/\[[\d\s.,\-e+]+\]/);
    if (!arrayMatch) {
      throw new Error('Could not parse embedding array from Claude response');
    }

    const parsed: number[] = JSON.parse(arrayMatch[0]);

    if (!Array.isArray(parsed) || parsed.length !== 100) {
      throw new Error(`Expected 100 dimensions, got ${parsed.length}`);
    }

    // Normalize to unit vector
    const magnitude = Math.sqrt(parsed.reduce((sum, v) => sum + v * v, 0));
    const normalized = magnitude > 0 ? parsed.map((v) => v / magnitude) : parsed;

    // Pad to 1536 dims with zeros (to match Atlas Vector Search index)
    const padded = [...normalized, ...Array(1536 - 100).fill(0)];
    return padded;
  } catch (error) {
    const err = error as Error;
    logger.error('Failed to generate embedding', { error: err.message, textSnippet: cleanedText.slice(0, 100) });

    // Return a zero vector as fallback (vector search will just not find it)
    return Array(1536).fill(0);
  }
}

/**
 * Generate a personalized learning path using Claude
 */
export async function generateLearningPath(
  goal: string,
  currentLevel: string,
  timeAvailable: string,
  certifications: Partial<ICertification>[]
): Promise<LearningPathResponse> {
  const client = getClient();

  const certList = certifications
    .slice(0, 30)
    .map(
      (c, i) =>
        `${i + 1}. [ID: ${(c as { _id?: { toString(): string } })._id?.toString() || 'unknown'}] ${c.title} | ${c.provider} | ${c.level} | ${c.duration} | ${c.category} | Free: ${c.isFree}`
    )
    .join('\n');

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 2000,
    system: `You are an expert AI/ML learning advisor. You help people build structured learning paths to achieve their career goals in AI and machine learning. You are practical, encouraging, and provide clear reasoning for your recommendations. Always respond with valid JSON only.`,
    messages: [
      {
        role: 'user',
        content: `Create a personalized learning path for someone with the following profile:

GOAL: ${goal}
CURRENT LEVEL: ${currentLevel}
TIME AVAILABLE PER WEEK: ${timeAvailable}

AVAILABLE CERTIFICATIONS:
${certList}

Return a JSON object with this exact structure:
{
  "goal": "restated goal",
  "totalWeeks": <number>,
  "path": [
    {
      "certificationId": "<from the [ID: ...] in the list>",
      "title": "<cert title>",
      "provider": "<provider>",
      "level": "<level>",
      "reason": "<why this cert at this step>",
      "order": <1, 2, 3...>,
      "estimatedWeeks": <weeks to complete>
    }
  ],
  "summary": "<2-3 sentence overview of this learning path>",
  "tips": ["<practical tip 1>", "<tip 2>", "<tip 3>"]
}

Select 5-8 certifications that form a logical progression. Start with foundational, build up. Only use IDs from the provided list.`,
      },
    ],
  });

  const content = response.content[0];
  if (content.type !== 'text') {
    throw new Error('Unexpected response type from Claude');
  }

  try {
    const jsonMatch = content.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in response');
    const parsed: LearningPathResponse = JSON.parse(jsonMatch[0]);
    return parsed;
  } catch (parseErr) {
    logger.error('Failed to parse learning path response', { response: content.text });
    throw new Error('Failed to parse AI learning path response');
  }
}

/**
 * Generate certification recommendations based on interests and level
 */
export async function generateRecommendations(
  interests: string[],
  level: string,
  certifications: Partial<ICertification>[]
): Promise<RecommendationResponse> {
  const client = getClient();

  const certList = certifications
    .slice(0, 40)
    .map(
      (c, i) =>
        `${i + 1}. [ID: ${(c as { _id?: { toString(): string } })._id?.toString() || 'unknown'}] ${c.title} | ${c.provider} | ${c.level} | ${c.category} | Tags: ${(c.tags || []).join(', ')}`
    )
    .join('\n');

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1500,
    system: `You are an AI learning advisor specializing in AI/ML certifications. Recommend the most relevant certifications based on a learner's interests and current skill level. Always respond with valid JSON only.`,
    messages: [
      {
        role: 'user',
        content: `Recommend the best certifications for this learner:

INTERESTS: ${interests.join(', ')}
CURRENT LEVEL: ${level}

AVAILABLE CERTIFICATIONS:
${certList}

Return JSON with this structure:
{
  "recommendations": [
    {
      "certificationId": "<ID from list>",
      "title": "<title>",
      "provider": "<provider>",
      "level": "<level>",
      "reason": "<specific reason why this matches their interests>",
      "matchScore": <0-100>
    }
  ],
  "reasoning": "<overall explanation of recommendation strategy>"
}

Select exactly 6 certifications. Match them to the stated interests and level. Include matchScore based on relevance (100 = perfect match).`,
      },
    ],
  });

  const content = response.content[0];
  if (content.type !== 'text') {
    throw new Error('Unexpected response type from Claude');
  }

  try {
    const jsonMatch = content.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in response');
    const parsed: RecommendationResponse = JSON.parse(jsonMatch[0]);
    return parsed;
  } catch (parseErr) {
    logger.error('Failed to parse recommendations response', { response: content.text });
    throw new Error('Failed to parse AI recommendations response');
  }
}

/**
 * Chat with AI learning advisor - returns full response text
 */
export async function chatWithAdvisor(
  message: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
  relevantCerts: Partial<ICertification>[]
): Promise<string> {
  const client = getClient();

  const certContext =
    relevantCerts.length > 0
      ? `\n\nRELEVANT CERTIFICATIONS IN OUR DIRECTORY:\n${relevantCerts
          .slice(0, 10)
          .map(
            (c) =>
              `- ${c.title} (${c.provider}, ${c.level}, ${c.duration}, Free: ${c.isFree}) - ${c.description?.slice(0, 100)}...`
          )
          .join('\n')}`
      : '';

  const systemPrompt = `You are an expert AI learning advisor for the AI For Good Initiatives certification directory. You help learners discover, plan, and complete AI/ML certifications. You are knowledgeable, encouraging, and practical.

Your capabilities:
- Recommend certifications from our directory based on goals and interests
- Explain AI/ML concepts clearly
- Help learners create study plans
- Answer questions about specific courses
- Guide career transitions into AI/ML
- Discuss latest AI trends and how certifications relate to them

Always be specific and reference actual certifications when relevant. Keep responses concise but complete (2-4 paragraphs max).${certContext}`;

  const messages: Anthropic.MessageParam[] = [
    ...history.map((h) => ({
      role: h.role as 'user' | 'assistant',
      content: h.content,
    })),
    {
      role: 'user',
      content: message,
    },
  ];

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1000,
    system: systemPrompt,
    messages,
  });

  const content = response.content[0];
  if (content.type !== 'text') {
    throw new Error('Unexpected response type from Claude');
  }

  return content.text;
}

/**
 * Generate an enhanced AI description for a certification
 */
export async function enhanceDescription(cert: Partial<ICertification>): Promise<string> {
  const client = getClient();

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 500,
    system: `You are a technical writer specializing in AI/ML educational content. Write compelling, accurate, and SEO-friendly course descriptions. Keep descriptions between 150-200 words. Focus on: what learners will gain, practical skills, career relevance, and prerequisites.`,
    messages: [
      {
        role: 'user',
        content: `Enhance the description for this certification:

Title: ${cert.title}
Provider: ${cert.provider}
Level: ${cert.level}
Category: ${cert.category}
Duration: ${cert.duration}
Tags: ${(cert.tags || []).join(', ')}
Original Description: ${cert.description}

Write an enhanced description that is more compelling and detailed. Do not add false information. Keep it factual but engaging. Return only the description text, no headers or extra formatting.`,
      },
    ],
  });

  const content = response.content[0];
  if (content.type !== 'text') {
    throw new Error('Unexpected response type from Claude');
  }

  return content.text.trim();
}
