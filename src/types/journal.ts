export interface JournalEntry {
    id: string;
    user_id: string;
    title?: string;
    created_at: string;
    entry_blocks?: EntryBlock[];
}

export type BlockRole = 'human' | 'ai';

export interface EntryBlock {
    id: string;
    entry_id: string;
    role: BlockRole;
    content: string;
    metadata?: any;
    order_index: number;
}

export interface ReflectionResponse {
    reflections: string[];
    questions: string[];
    title: string;
}
