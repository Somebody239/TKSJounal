'use client'

import { useEffect, useState } from 'react'
import { JournalEntry } from '@/types/journal'
import { getEntries } from '@/lib/journal'
import { useAuth } from '@/components/providers/AuthProvider'
import { motion } from 'motion/react'
import { Search } from 'lucide-react'

export function HistoryCoordinator({ onSelect }: { onSelect: (id: string) => void }) {
    const { user } = useAuth()
    const [entries, setEntries] = useState<JournalEntry[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState("")

    useEffect(() => {
        if (user) {
            getEntries(user.id).then(data => {
                setEntries(data || [])
                setLoading(false)
            })
        }
    }, [user])

    const filtered = entries.filter(e => {
        const term = search.toLowerCase()
        const matchTitle = e.title?.toLowerCase().includes(term) ?? false
        // Search in blocks if available
        const matchBlocks = e.entry_blocks?.some(b => b.content.toLowerCase().includes(term)) ?? false

        return term === "" || matchTitle || matchBlocks
    })

    return (
        <div className="h-full flex flex-col p-10 max-w-4xl mx-auto">
            <div className="flex items-center space-x-4 mb-8">
                <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-accent to-foreground">History</h1>
                <div className="flex-1" />
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                    <input
                        type="text"
                        placeholder="Search..."
                        className="pl-10 pr-4 py-2 bg-muted/20 rounded-lg focus:outline-none focus:ring-1 focus:ring-accent"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>
            </div>

            {loading ? (
                <div>Loading...</div>
            ) : (
                <div className="grid gap-4">
                    {filtered.map(entry => (
                        <motion.div
                            key={entry.id}
                            layoutId={entry.id}
                            onClick={() => onSelect(entry.id)}
                            className="p-6 rounded-xl bg-muted/10 hover:bg-muted/20 cursor-pointer transition-colors border border-transparent hover:border-accent/10"
                        >
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-sm text-muted-foreground">{new Date(entry.created_at).toLocaleDateString()}</span>
                                <div className="w-2 h-2 rounded-full bg-accent/50" />
                            </div>
                            {/* Display snippet? title? */}
                            <h3 className="text-lg font-medium">{entry.title || "Untitled Entry"}</h3>
                        </motion.div>
                    ))}
                </div>
            )}
        </div>
    )
}
