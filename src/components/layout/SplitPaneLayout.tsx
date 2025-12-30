'use client'

import { useState, useEffect } from 'react'
import { motion } from 'motion/react'
import { JournalEditor } from '@/components/journal/JournalEditor'
import { DoneButton } from '@/components/journal/DoneButton'
import { ReflectionPanel } from '@/components/reflection/ReflectionPanel'
import { ReflectionResponse, EntryBlock } from '@/types/journal'
import { createNewEntry, addBlock, getEntry } from '@/lib/journal'
import { useAuth } from '@/components/providers/AuthProvider'

interface SplitPaneLayoutProps {
    initialEntryId?: string | null
}

export function SplitPaneLayout({ initialEntryId }: SplitPaneLayoutProps) {
    const { user } = useAuth()
    const [isReflecting, setIsReflecting] = useState(false)
    const [content, setContent] = useState("")
    const [reflectionData, setReflectionData] = useState<ReflectionResponse | null>(null)
    const [loading, setLoading] = useState(false)
    const [currentEntryId, setCurrentEntryId] = useState<string | null>(null)
    const [blocks, setBlocks] = useState<EntryBlock[]>([])

    // Load entry if selected from history
    useEffect(() => {
        if (initialEntryId) {
            getEntry(initialEntryId).then(entry => {
                if (entry) {
                    setCurrentEntryId(entry.id)
                    setBlocks(entry.entry_blocks || [])
                    setContent("") // Start fresh block
                    // If last block was AI, maybe don't reflect immediately, just show it.
                }
            })
        } else {
            // Reset for new entry
            setCurrentEntryId(null)
            setBlocks([])
            setContent("")
            setIsReflecting(false)
        }
    }, [initialEntryId])

    // Focus Mode (Ctrl+K)
    const [focusMode, setFocusMode] = useState(false)
    useEffect(() => {
        const down = (e: KeyboardEvent) => {
            if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                setFocusMode(prev => !prev)
            }
        }
        document.addEventListener('keydown', down)
        return () => document.removeEventListener('keydown', down)
    }, [])

    const handleDone = async () => {
        if (!user) {
            alert("Please login to save entries");
        }

        setLoading(true);
        try {
            let entryId = currentEntryId;

            // 1. Create Entry if needed
            if (!entryId && user) {
                const entry = await createNewEntry(user.id);
                if (entry) {
                    entryId = entry.id;
                    setCurrentEntryId(entry.id);
                }
            }

            // 2. Save Human Block
            if (entryId) {
                const block = await addBlock(entryId, 'human', content);
                if (block) setBlocks(prev => [...prev, block]);
            } else {
                // Mock block for demo if no user
                setBlocks(prev => [...prev, { id: 'temp', role: 'human', content: content } as any]);
            }

            // 3. Call AI
            // Construct full context from previous blocks + current
            const fullContext = blocks.filter(b => b.role === 'human').map(b => b.content).join('\n') + '\n' + content;

            const res = await fetch('/api/reflection', {
                method: 'POST',
                body: JSON.stringify({ content: fullContext }),
            });

            if (!res.ok) throw new Error("Failed to reflect");

            const data = await res.json();
            setReflectionData(data);

            // 4. Save AI Block
            if (entryId) {
                const aiBlock = await addBlock(entryId, 'ai', JSON.stringify(data), { type: 'reflection' });
                if (aiBlock) setBlocks(prev => [...prev, aiBlock]);
            }

            setContent(""); // Clear editor for next block
            setIsReflecting(true);
        } catch (e) {
            console.error(e);
            alert("Reflection failed. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    const handleQuestionClick = (q: string) => {
        setContent(q + "\n");
        setIsReflecting(false);
    }

    return (
        <div className="flex h-full w-full overflow-hidden relative">
            {/* Writing Pane */}
            <motion.div
                className="h-full flex flex-col p-8 relative z-10 bg-background overflow-y-auto"
                initial={{ width: "100%" }}
                animate={{ width: isReflecting ? "60%" : "100%" }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
            >
                <div className="flex-1 max-w-3xl mx-auto w-full flex flex-col pt-16">
                    {/* Timeline of previous blocks */}
                    <div className="space-y-6 mb-8 text-muted-foreground/80">
                        {blocks.map((block, i) => (
                            <div key={i} className={block.role === 'ai' ? 'hidden' : 'block prose dark:prose-invert'}>
                                {block.content.split('\n').map((line, j) => <p key={j}>{line}</p>)}
                            </div>
                        ))}
                    </div>

                    <JournalEditor content={content} setContent={setContent} />
                </div>

                <div className={`transition-opacity duration-300 ${focusMode ? 'opacity-0 hover:opacity-100' : 'opacity-100'} absolute bottom-12 right-12`}>
                    <DoneButton
                        onDone={handleDone}
                        disabled={content.length < 10}
                        loading={loading}
                    />
                </div>
            </motion.div>

            {/* Reflection Pane */}
            <motion.div
                className="h-full bg-muted/5 border-l border-muted/50 absolute right-0 top-0 bottom-0"
                initial={{ width: "0%", opacity: 0 }}
                animate={{ width: isReflecting ? "40%" : "0%", opacity: isReflecting ? 1 : 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
            >
                {isReflecting && <ReflectionPanel data={reflectionData} onQuestionClick={handleQuestionClick} />}
            </motion.div>
        </div>
    )
}
