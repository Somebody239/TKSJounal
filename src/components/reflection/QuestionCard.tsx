'use client'

import { motion } from 'motion/react'
import { Copy } from 'lucide-react'

export function QuestionCard({ question, onClick, index = 0 }: { question: string, onClick: () => void, index?: number }) {
    return (
        <motion.button
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + (index * 0.1) }}
            onClick={onClick}
            className="w-full text-left p-6 rounded-xl bg-muted/40 hover:bg-muted/60 transition-colors border border-transparent hover:border-accent/20 group relative overflow-hidden"
        >
            <p className="font-medium pr-8">{question}</p>
            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity text-accent">
                <Copy size={16} />
            </div>
        </motion.button>
    )
}
