'use client'

import { motion } from 'motion/react'
import { ReflectionResponse } from '@/types/journal'
import { QuestionCard } from './QuestionCard'

interface ReflectionPanelProps {
    data: ReflectionResponse | null
    onQuestionClick: (q: string) => void
}

export function ReflectionPanel({ data, onQuestionClick }: ReflectionPanelProps) {
    if (!data) return null;

    return (
        <div className="h-full flex flex-col p-8 space-y-8 overflow-y-auto">
            <div className="space-y-4">
                <h3 className="text-xl font-semibold text-accent">Analysis</h3>
                <div className="space-y-4">
                    {data.reflections.map((ref, i) => (
                        <motion.p
                            key={i}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="text-muted-foreground leading-relaxed"
                        >
                            {ref}
                        </motion.p>
                    ))}
                </div>
            </div>

            <div className="space-y-4">
                <h3 className="text-xl font-semibold text-accent">Reflect</h3>
                <div className="grid gap-4">
                    {data.questions.map((q, i) => (
                        <QuestionCard key={i} question={q} onClick={() => onQuestionClick(q)} index={i} />
                    ))}
                </div>
            </div>
        </div>
    )
}
