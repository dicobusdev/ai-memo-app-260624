import { Memo } from '@/types/memo'

export interface SummarizeResult {
  summary: string
  tags: string[]
}

interface SummarizeErrorResponse {
  error: string
}

export async function summarizeMemo(memo: Memo): Promise<SummarizeResult> {
  const response = await fetch('/api/summarize', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: memo.title,
      content: memo.content,
    }),
  })

  const data: SummarizeResult | SummarizeErrorResponse = await response.json()

  if (!response.ok) {
    const errorMessage =
      'error' in data ? data.error : '메모 요약에 실패했습니다.'
    throw new Error(errorMessage)
  }

  if (!('summary' in data) || !data.summary) {
    throw new Error('요약 결과를 받지 못했습니다.')
  }

  return {
    summary: data.summary,
    tags: Array.isArray(data.tags) ? data.tags : [],
  }
}
