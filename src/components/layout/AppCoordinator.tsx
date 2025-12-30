'use client'

import { useState } from 'react'
import { SplitPaneLayout } from './SplitPaneLayout'
import { HistoryCoordinator } from '@/components/history/HistoryCoordinator'
import { BookOpen, PenLine } from 'lucide-react'

export type AppMode = 'write' | 'history'

export function AppCoordinator() {
    const [mode, setMode] = useState<AppMode>('write')
    const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null)

    const handleSelectEntry = (id: string) => {
        setSelectedEntryId(id)
        setMode('write')
    }

    const handleNewEntry = () => {
        setSelectedEntryId(null)
        setMode('write')
    }

    return (
        <div className="h-screen w-screen flex flex-col bg-background text-foreground">
            {/* Centered Navigation */}
            <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 flex gap-1 p-1 rounded-full bg-muted/20 backdrop-blur-sm border border-muted/30">
                <button
                    onClick={handleNewEntry}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all ${mode === 'write'
                            ? 'bg-accent text-white'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                >
                    <PenLine size={16} />
                    <span className="text-sm font-medium">Write</span>
                </button>
                <button
                    onClick={() => setMode('history')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all ${mode === 'history'
                            ? 'bg-accent text-white'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                >
                    <BookOpen size={16} />
                    <span className="text-sm font-medium">History</span>
                </button>
            </div>

            {/* Main Content */}
            {mode === 'write' ? (
                <SplitPaneLayout initialEntryId={selectedEntryId} />
            ) : (
                <HistoryCoordinator onSelect={handleSelectEntry} />
            )}
        </div>
    )
}
