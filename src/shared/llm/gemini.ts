import { GoogleGenerativeAI, GenerativeModel, GenerationConfig } from '@google/generative-ai';
import { z, ZodSchema } from 'zod';

// Initialize Gemini client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// Default generation config for structured output
const defaultConfig: GenerationConfig = {
    temperature: 0.7,
    topP: 0.95,
    topK: 40,
    maxOutputTokens: 8192,
    responseMimeType: 'application/json',
};

// Get the Gemini Flash model
export function getModel(config?: Partial<GenerationConfig>): GenerativeModel {
    return genAI.getGenerativeModel({
        model: 'models/gemini-2.5-flash',
        generationConfig: { ...defaultConfig, ...config },
    });
}

// Generic function to call Gemini with a schema
export async function generateWithSchema<T>(
    systemPrompt: string,
    userPrompt: string,
    schema: ZodSchema<T>,
    config?: Partial<GenerationConfig>
): Promise<T> {
    const model = getModel(config);

    // Combine system and user prompts
    const fullPrompt = `${systemPrompt}\n\n---\n\nUser Input:\n${userPrompt}\n\n---\n\nRespond with valid JSON only.`;

    const result = await model.generateContent(fullPrompt);
    const response = result.response;
    const text = response.text();

    // Parse JSON response
    let parsed: unknown;
    try {
        // Clean up potential markdown code blocks
        const cleanedText = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        parsed = JSON.parse(cleanedText);
    } catch (error) {
        throw new Error(`Failed to parse AI response as JSON: ${text}`);
    }

    // Validate against schema
    const validated = schema.safeParse(parsed);
    if (!validated.success) {
        throw new Error(`AI response validation failed: ${validated.error.message}`);
    }

    return validated.data;
}

// Simple text generation (no schema validation)
export async function generateText(
    systemPrompt: string,
    userPrompt: string,
    config?: Partial<GenerationConfig>
): Promise<string> {
    const model = getModel({ ...config, responseMimeType: 'text/plain' });

    const fullPrompt = `${systemPrompt}\n\n---\n\nUser Input:\n${userPrompt}`;

    const result = await model.generateContent(fullPrompt);
    return result.response.text();
}

// Build context from memory for prompts
export function buildMemoryContext(memory: {
    dailySummary?: string;
    weeklySummary?: string;
    identityInfo?: string;
    recentActivity?: string;
}): string {
    const parts: string[] = [];

    if (memory.identityInfo) {
        parts.push(`## User Profile\n${memory.identityInfo}`);
    }

    if (memory.weeklySummary) {
        parts.push(`## This Week's Summary\n${memory.weeklySummary}`);
    }

    if (memory.dailySummary) {
        parts.push(`## Yesterday's Summary\n${memory.dailySummary}`);
    }

    if (memory.recentActivity) {
        parts.push(`## Recent Activity\n${memory.recentActivity}`);
    }

    return parts.length > 0 ? parts.join('\n\n') : 'No prior memory available.';
}

export default {
    getModel,
    generateWithSchema,
    generateText,
    buildMemoryContext,
};
