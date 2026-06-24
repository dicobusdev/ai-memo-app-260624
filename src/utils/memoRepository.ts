import { Memo } from '@/types/memo'
import { supabase } from './supabaseClient'

interface MemoRow {
  id: string
  title: string
  content: string
  category: string
  tags: string[]
  summary: string | null
  created_at: string
  updated_at: string
}

function rowToMemo(row: MemoRow): Memo {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    category: row.category,
    tags: row.tags ?? [],
    summary: row.summary ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export const memoRepository = {
  getMemos: async (): Promise<Memo[]> => {
    const { data, error } = await supabase
      .from('memos')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error loading memos:', error)
      return []
    }

    return (data as MemoRow[]).map(rowToMemo)
  },

  addMemo: async (memo: Memo): Promise<void> => {
    const { error } = await supabase.from('memos').insert({
      id: memo.id,
      title: memo.title,
      content: memo.content,
      category: memo.category,
      tags: memo.tags,
      summary: memo.summary ?? null,
      created_at: memo.createdAt,
      updated_at: memo.updatedAt,
    })

    if (error) {
      console.error('Error adding memo:', error)
      throw error
    }
  },

  updateMemo: async (memo: Memo): Promise<void> => {
    const { error } = await supabase
      .from('memos')
      .update({
        title: memo.title,
        content: memo.content,
        category: memo.category,
        tags: memo.tags,
        summary: memo.summary ?? null,
        updated_at: memo.updatedAt,
      })
      .eq('id', memo.id)

    if (error) {
      console.error('Error updating memo:', error)
      throw error
    }
  },

  deleteMemo: async (id: string): Promise<void> => {
    const { error } = await supabase.from('memos').delete().eq('id', id)

    if (error) {
      console.error('Error deleting memo:', error)
      throw error
    }
  },

  updateMemoSummary: async (id: string, summary: string): Promise<void> => {
    const { error } = await supabase
      .from('memos')
      .update({ summary, updated_at: new Date().toISOString() })
      .eq('id', id)

    if (error) {
      console.error('Error updating memo summary:', error)
      throw error
    }
  },

  bulkInsert: async (memos: Memo[]): Promise<void> => {
    const rows = memos.map(memo => ({
      id: memo.id,
      title: memo.title,
      content: memo.content,
      category: memo.category,
      tags: memo.tags,
      summary: memo.summary ?? null,
      created_at: memo.createdAt,
      updated_at: memo.updatedAt,
    }))

    const { error } = await supabase.from('memos').insert(rows)

    if (error) {
      console.error('Error bulk inserting memos:', error)
      throw error
    }
  },
}
