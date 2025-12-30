import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY || 'dummy-key-to-pass-build',
});

export const runtime = 'edge';
export const preferredRegion = 'home';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
    try {
        const { content } = await req.json();

        if (!content || content.length < 10) {
            return NextResponse.json({ error: 'Content too short' }, { status: 400 });
        }

        const completion = await openai.chat.completions.create({
            model: "gpt-4-turbo",
            messages: [
                {
                    role: "system",
                    content: `You are a thoughtful journaling assistant. 
Analyze the user's journal entry. 
Return a JSON object with:
1. "title": A short, evocative title for this journal entry (max 50 characters, no quotes).
2. "reflections": An array of 1-2 insightful, empathetic observations or affirmations (max 150 chars each).
3. "questions": Exactly 2 probing, open-ended questions to encourage deeper reflection.
Ensure the tone is warm, non-judgmental, and curious.
Output strict JSON.`
                },
                {
                    role: "user",
                    content: content
                }
            ],
            response_format: { type: "json_object" }
        });

        const result = JSON.parse(completion.choices[0].message.content || "{}");

        // Validate shape
        if (!result.questions || !Array.isArray(result.questions) || result.questions.length !== 2) {
            throw new Error("Invalid AI response shape");
        }

        // Ensure title exists
        if (!result.title) {
            result.title = "Untitled Entry";
        }

        return NextResponse.json(result);
    } catch (error: any) {
        console.error("AI Reflection Error:", error);
        return NextResponse.json(
            { error: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
