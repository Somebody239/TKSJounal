'use client'

import { useEffect, useState } from 'react'
import { JournalEntry } from '@/types/journal'
import { getEntries, getLocalEntries, deleteEntry, deleteLocalEntry } from '@/lib/journal'
import { useAuth } from '@/components/providers/AuthProvider'
import { motion, AnimatePresence } from 'motion/react'
import { Search, FileText, Trash2 } from 'lucide-react'

export function HistoryCoordinator({ onSelect }: { onSelect: (id: string) => void }) {
    const { user, loading: authLoading } = useAuth()
    const [entries, setEntries] = useState<JournalEntry[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState("")

    const loadEntries = async () => {
        if (user) {
            const data = await getEntries(user.id)
            setEntries(data || [])
        } else {
            const localData = getLocalEntries()
            setEntries(localData)
        }
        setLoading(false)
    }

    useEffect(() => {
        if (authLoading) return;
        loadEntries()
    }, [user, authLoading])

    const handleDelete = async (e: React.MouseEvent, entryId: string) => {
        e.stopPropagation() // Prevent triggering onSelect

        if (!confirm('Delete this entry?')) return

        if (user && !entryId.startsWith('local-')) {
            await deleteEntry(entryId)
        } else {
            deleteLocalEntry(entryId)
        }

        // Refresh list
        setEntries(prev => prev.filter(entry => entry.id !== entryId))
    }

    const filtered = entries.filter(e => {
        const term = search.toLowerCase()
        const matchTitle = e.title?.toLowerCase().includes(term) ?? false
        const matchBlocks = e.entry_blocks?.some(b => b.content.toLowerCase().includes(term)) ?? false
        return term === "" || matchTitle || matchBlocks
    })

    const getPreview = (entry: JournalEntry) => {
        const humanBlocks = entry.entry_blocks?.filter(b => b.role === 'human') || []
        if (humanBlocks.length === 0) return "No content yet"
        return humanBlocks[0].content.split('\n')[0].slice(0, 100) + (humanBlocks[0].content.length > 100 ? '...' : '')
    }

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr)
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    }

    return (
        <div className="h-full flex flex-col pt-20 overflow-y-auto">
            <div className="max-w-3xl mx-auto w-full px-8 py-10">
                {/* Header */}
                <div className="flex items-center justify-between mb-10">
                    <h1 className="text-3xl font-serif text-foreground">History</h1>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                        <input
                            type="text"
                            placeholder="Search..."
                            className="pl-10 pr-4 py-2 bg-muted/10 rounded-lg border border-muted/20 focus:outline-none focus:border-accent/50 transition-colors"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                {loading || authLoading ? (
                    <div className="text-muted-foreground">Loading...</div>
                ) : filtered.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <FileText className="w-16 h-16 text-muted-foreground/30 mb-4" />
                        <h2 className="text-xl font-medium text-muted-foreground mb-2">
                            {search ? "No entries found" : "No entries yet"}
                        </h2>
                        <p className="text-muted-foreground/70">
                            {search ? "Try a different search term" : "Start writing to create your first entry"}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        <AnimatePresence>
                            {filtered.map(entry => (
                                <motion.div
                                    key={entry.id}
                                    layout
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, x: -100 }}
                                    onClick={() => onSelect(entry.id)}
                                    whileHover={{ x: 4 }}
                                    className="group cursor-pointer py-4 relative"
                                >
                                    {/* Delete button */}
                                    <button
                                        onClick={(e) => handleDelete(e, entry.id)}
                                        className="absolute right-0 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-2 text-muted-foreground hover:text-red-500 transition-all"
                                    >
                                        <Trash2 size={16} />
                                    </button>

                                    {/* BlogCard Style */}
                                    <div className="flex items-end gap-2 pr-10">
                                        <span className="text-xl font-serif text-foreground group-hover:text-accent transition-colors duration-300">
                                            {entry.title || "Untitled Entry"}
                                        </span>
                                        <span className="flex-1 border-b border-dashed border-muted-foreground/30 group-hover:border-accent/50 mb-[6px] transition-colors duration-300" />
                                        <span className="text-sm font-mono text-muted-foreground group-hover:text-accent uppercase transition-colors duration-300">
                                            {formatDate(entry.created_at)}
                                        </span>
                                    </div>
                                    <p className="text-muted-foreground/70 mt-1 group-hover:text-accent/70 transition-colors duration-300 line-clamp-1 pr-10">
                                        {getPreview(entry)}
                                    </p>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </div>
        </div>
    )
}
