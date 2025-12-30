import { createClient } from '@/lib/supabase/client'
import { JournalEntry, EntryBlock } from '@/types/journal'

const supabase = createClient()

// ============ SUPABASE OPERATIONS ============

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

export async function updateEntryTitle(entryId: string, title: string): Promise<boolean> {
    const { error } = await supabase
        .from('journal_entries')
        .update({ title })
        .eq('id', entryId)

    if (error) {
        console.error('Error updating title:', error)
        return false
    }
    return true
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

// ============ LOCAL STORAGE FALLBACK ============

const LOCAL_STORAGE_KEY = 'journal_entries_local'

export function getLocalEntries(): JournalEntry[] {
    if (typeof window === 'undefined') return []
    const data = localStorage.getItem(LOCAL_STORAGE_KEY)
    return data ? JSON.parse(data) : []
}

export function saveLocalEntry(entry: JournalEntry): void {
    if (typeof window === 'undefined') return
    const entries = getLocalEntries()
    const existingIndex = entries.findIndex(e => e.id === entry.id)
    if (existingIndex >= 0) {
        entries[existingIndex] = entry
    } else {
        entries.unshift(entry)
    }
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(entries))
}

export function getLocalEntry(id: string): JournalEntry | null {
    const entries = getLocalEntries()
    return entries.find(e => e.id === id) || null
}

export function deleteLocalEntry(id: string): void {
    if (typeof window === 'undefined') return
    const entries = getLocalEntries().filter(e => e.id !== id)
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(entries))
}

export async function deleteEntry(id: string): Promise<boolean> {
    // First delete blocks, then entry
    await supabase.from('entry_blocks').delete().eq('entry_id', id)
    const { error } = await supabase.from('journal_entries').delete().eq('id', id)
    if (error) {
        console.error('Error deleting entry:', error)
        return false
    }
    return true
}
