'use client'

import { useRef, useEffect } from 'react'
import { motion } from 'motion/react'

interface JournalEditorProps {
    content: string
    setContent: (text: string) => void
}

export function JournalEditor({ content, setContent }: JournalEditorProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null)

    // Auto-resize
    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto'
            textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px'
        }
    }, [content])

    const wordCount = content.trim().length > 0 ? content.trim().split(/\s+/).length : 0

    return (
        <div className="w-full relative h-full flex flex-col">
            <div className="absolute top-0 right-0 text-muted-foreground text-sm font-mono opacity-50">
                {wordCount} words
            </div>

            <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="What's on your mind?"
                className="w-full bg-transparent text-xl md:text-2xl leading-relaxed outline-none resize-none placeholder:text-muted/40 font-serif"
                style={{ minHeight: '300px' }}
                spellCheck={false}
            />
        </div>
    )
}
