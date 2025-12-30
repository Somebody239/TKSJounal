'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { JournalEditor } from '@/components/journal/JournalEditor'
import { DoneButton } from '@/components/journal/DoneButton'
import { ReflectionResponse, EntryBlock, JournalEntry } from '@/types/journal'
import { createNewEntry, addBlock, getEntry, updateEntryTitle, saveLocalEntry, getLocalEntry } from '@/lib/journal'
import { useAuth } from '@/components/providers/AuthProvider'
import { Check } from 'lucide-react'

interface SplitPaneLayoutProps {
    initialEntryId?: string | null
}

export function SplitPaneLayout({ initialEntryId }: SplitPaneLayoutProps) {
    const { user } = useAuth()
    const [content, setContent] = useState("")
    const [reflectionData, setReflectionData] = useState<ReflectionResponse | null>(null)
    const [loading, setLoading] = useState(false)
    const [currentEntryId, setCurrentEntryId] = useState<string | null>(null)
    const [currentTitle, setCurrentTitle] = useState<string | null>(null)
    const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved')
    const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null)

    // Load entry if selected from history
    useEffect(() => {
        if (initialEntryId) {
            if (user) {
                getEntry(initialEntryId).then(entry => {
                    if (entry) loadEntry(entry)
                })
            } else {
                const localEntry = getLocalEntry(initialEntryId)
                if (localEntry) loadEntry(localEntry)
            }
        } else {
            setCurrentEntryId(null)
            setCurrentTitle(null)
            setContent("")
            setReflectionData(null)
        }
    }, [initialEntryId, user])

    const loadEntry = (entry: JournalEntry) => {
        setCurrentEntryId(entry.id)
        setCurrentTitle(entry.title || null)
        const humanBlocks = entry.entry_blocks?.filter(b => b.role === 'human') || []
        const aiBlocks = entry.entry_blocks?.filter(b => b.role === 'ai') || []
        if (humanBlocks.length > 0) {
            setContent(humanBlocks.map(b => b.content).join('\n\n'))
        }
        if (aiBlocks.length > 0) {
            try {
                const lastAi = JSON.parse(aiBlocks[aiBlocks.length - 1].content)
                setReflectionData(lastAi)
            } catch { }
        }
    }

    // Auto-save with debounce (saves draft to localStorage on every keystroke)
    const autoSave = useCallback((text: string) => {
        if (text.length < 5) return;

        setSaveStatus('saving')

        // Clear previous timeout
        if (saveTimeoutRef.current) {
            clearTimeout(saveTimeoutRef.current)
        }

        // Debounce save by 500ms
        saveTimeoutRef.current = setTimeout(() => {
            let entryId = currentEntryId
            if (!entryId) {
                entryId = `local-${Date.now()}`
                setCurrentEntryId(entryId)
            }

            // Save draft to localStorage (quick save, no AI call)
            const draftEntry: JournalEntry = {
                id: entryId,
                user_id: 'local',
                title: currentTitle || 'Draft',
                created_at: new Date().toISOString(),
                entry_blocks: [
                    { id: `b1-${Date.now()}`, entry_id: entryId, role: 'human', content: text, order_index: 0 }
                ]
            }
            saveLocalEntry(draftEntry)
            setSaveStatus('saved')
        }, 500)
    }, [currentEntryId, currentTitle])

    // Handle content change with auto-save
    const handleContentChange = (newContent: string) => {
        setContent(newContent)
        setSaveStatus('unsaved')
        autoSave(newContent)
    }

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
        if (content.length < 10) return;

        setLoading(true);
        try {
            let entryId = currentEntryId;

            if (!entryId) {
                if (user) {
                    const entry = await createNewEntry(user.id);
                    if (entry) {
                        entryId = entry.id;
                        setCurrentEntryId(entry.id);
                    }
                } else {
                    entryId = `local-${Date.now()}`;
                    setCurrentEntryId(entryId);
                }
            }

            // Call AI for title + reflection
            const res = await fetch('/api/reflection', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content }),
            });

            if (!res.ok) throw new Error("Failed to reflect");

            const data: ReflectionResponse = await res.json();
            setReflectionData(data);
            setCurrentTitle(data.title);

            // Save to Supabase or localStorage
            if (user && entryId && !entryId.startsWith('local-')) {
                await addBlock(entryId, 'human', content);
                await addBlock(entryId, 'ai', JSON.stringify(data), { type: 'reflection' });
                await updateEntryTitle(entryId, data.title);
            } else {
                const localEntry: JournalEntry = {
                    id: entryId!,
                    user_id: 'local',
                    title: data.title,
                    created_at: new Date().toISOString(),
                    entry_blocks: [
                        { id: `b1-${Date.now()}`, entry_id: entryId!, role: 'human', content, order_index: 0 },
                        { id: `b2-${Date.now()}`, entry_id: entryId!, role: 'ai', content: JSON.stringify(data), order_index: 1 }
                    ]
                };
                saveLocalEntry(localEntry);
            }

        } catch (e) {
            console.error(e);
            alert("Reflection failed. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    const handleQuestionClick = (q: string) => {
        handleContentChange(content + "\n\n" + q + "\n");
    }

    return (
        <div className="h-full w-full flex overflow-hidden pt-20">
            {/* Left Pane - Editor */}
            <motion.div
                className="h-full flex flex-col relative bg-background"
                initial={{ width: "100%" }}
                animate={{ width: reflectionData ? "60%" : "100%" }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
            >
                <div className={`flex-1 overflow-y-auto px-8 pb-32 transition-all duration-500 ${content.length === 0 && !currentTitle ? 'flex items-center justify-center' : 'py-8'}`}>
                    <div className="max-w-2xl mx-auto w-full">
                        {/* Title Display */}
                        {currentTitle && (
                            <motion.h1
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="text-2xl font-serif text-foreground/80 mb-8"
                            >
                                {currentTitle}
                            </motion.h1>
                        )}

                        {/* Editor */}
                        <JournalEditor content={content} setContent={handleContentChange} />
                    </div>
                </div>

                {/* Done Button - Bottom Right of Editor Pane */}
                <div className={`absolute bottom-8 right-8 transition-opacity duration-300 ${focusMode ? 'opacity-0 hover:opacity-100' : 'opacity-100'}`}>
                    <DoneButton
                        onDone={handleDone}
                        disabled={content.length < 10}
                        loading={loading}
                    />
                </div>
            </motion.div>

            {/* Right Pane - AI Reflection */}
            <AnimatePresence>
                {reflectionData && (
                    <motion.div
                        initial={{ width: 0, opacity: 0 }}
                        animate={{ width: "40%", opacity: 1 }}
                        exit={{ width: 0, opacity: 0 }}
                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                        className="h-full bg-muted/5 border-l border-muted/20 overflow-y-auto pt-20"
                    >
                        <div className="p-8">
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.2 }}
                            >
                                <h2 className="text-sm uppercase tracking-widest text-muted-foreground/50 mb-6">Reflection</h2>

                                {/* Observations */}
                                <div className="space-y-4 mb-8">
                                    {reflectionData.reflections?.map((r, i) => (
                                        <motion.p
                                            key={i}
                                            initial={{ opacity: 0, x: 20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: 0.3 + i * 0.1 }}
                                            className="text-foreground/70 italic leading-relaxed"
                                        >
                                            "{r}"
                                        </motion.p>
                                    ))}
                                </div>

                                {/* Questions */}
                                <h3 className="text-sm uppercase tracking-widest text-muted-foreground/50 mb-4">Go Deeper</h3>
                                <div className="space-y-3">
                                    {reflectionData.questions?.map((q, i) => (
                                        <motion.button
                                            key={i}
                                            initial={{ opacity: 0, x: 20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: 0.5 + i * 0.1 }}
                                            onClick={() => handleQuestionClick(q)}
                                            className="w-full text-left p-4 rounded-xl bg-accent/10 hover:bg-accent/20 border border-accent/20 hover:border-accent/40 transition-all group"
                                        >
                                            <p className="text-foreground/80 group-hover:text-accent transition-colors">{q}</p>
                                        </motion.button>
                                    ))}
                                </div>
                            </motion.div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}
