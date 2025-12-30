'use client'

import { useState } from 'react'
import { SplitPaneLayout } from './SplitPaneLayout'
import { HistoryCoordinator } from '@/components/history/HistoryCoordinator'
import { BookOpen, PenLine } from 'lucide-react'
import { motion } from 'motion/react'

export type AppMode = 'write' | 'history'

export function AppCoordinator() {
    const [mode, setMode] = useState<AppMode>('write')
    const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null)

    const handleSelectEntry = (id: string) => {
        setSelectedEntryId(id)
        setMode('write')
    }

    return (
        <div className="h-screen w-screen flex flex-col bg-background text-foreground relative">
            <div className="absolute top-6 left-6 z-50 flex gap-2">
                <button
                    onClick={() => {
                        setSelectedEntryId(null)
                        setMode('write')
                    }}
                    className={`p-2 rounded-lg transition-colors ${mode === 'write' ? 'bg-accent text-white' : 'text-muted-foreground hover:bg-muted/10'}`}
                >
                    <PenLine size={20} />
                </button>
                <button
                    onClick={() => setMode('history')}
                    className={`p-2 rounded-lg transition-colors ${mode === 'history' ? 'bg-accent text-white' : 'text-muted-foreground hover:bg-muted/10'}`}
                >
                    <BookOpen size={20} />
                </button>
            </div>

            {mode === 'write' ? (
                <SplitPaneLayout initialEntryId={selectedEntryId} />
            ) : (
                <HistoryCoordinator onSelect={handleSelectEntry} />
            )}
        </div>
    )
}
