'use client'

import { motion } from 'motion/react'
import { Check, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DoneButtonProps {
    onDone: () => void
    disabled?: boolean
    loading?: boolean
}

export function DoneButton({ onDone, disabled = false, loading = false }: DoneButtonProps) {
    return (
        <motion.button
            whileHover={{ scale: disabled ? 1 : 1.05 }}
            whileTap={{ scale: disabled ? 1 : 0.95 }}
            onClick={onDone}
            disabled={disabled || loading}
            className={cn(
                "rounded-full p-4 shadow-lg transition-colors duration-300 flex items-center justify-center",
                disabled
                    ? "bg-muted text-muted-foreground cursor-not-allowed opacity-50"
                    : "bg-accent text-white hover:bg-accent/90 shadow-accent/20"
            )}
        >
            {loading ? (
                <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
                <Check className="w-6 h-6" strokeWidth={3} />
            )}
        </motion.button>
    )
}
