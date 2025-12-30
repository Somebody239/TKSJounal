import { createClient } from '@/lib/supabase/client'
import { JournalEntry, EntryBlock } from '@/types/journal'

const supabase = createClient()

export async function createNewEntry(userId: string): Promise<JournalEntry | null> {
    const { data, error } = await supabase
        .from('journal_entries')
        .insert({ user_id: userId })
        .select()
        .single()

    if (error) {
        console.error('Error creating entry:', error)
        return null
    }
    return data
}

export async function addBlock(entryId: string, role: 'human' | 'ai', content: string, metadata?: any): Promise<EntryBlock | null> {
    const { count } = await supabase.from('entry_blocks').select('*', { count: 'exact', head: true }).eq('entry_id', entryId)
    const orderIndex = count || 0;

    const { data, error } = await supabase
        .from('entry_blocks')
        .insert({
            entry_id: entryId,
            role,
            content,
            metadata,
            order_index: orderIndex
        })
        .select()
        .single()

    if (error) {
        console.error('Error adding block:', error)
        return null
    }
    return data
}

export async function getEntries(userId: string) {
    const { data, error } = await supabase
        .from('journal_entries')
        .select(`
            *,
            entry_blocks (
                *
            )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

    if (error) return []
    return data
}

export async function getEntry(id: string) {
    const { data, error } = await supabase
        .from('journal_entries')
        .select(`
            *,
            entry_blocks (
                *
            )
        `)
        .eq('id', id)
        .order('order_index', { foreignTable: 'entry_blocks', ascending: true })
        .single()

    if (error) return null
    return data
}
