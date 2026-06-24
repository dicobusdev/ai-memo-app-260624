import { GoogleGenAI, Type } from '@google/genai'
import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

interface SummarizeRequestBody {
  title: string
  content: string
}

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    tags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ['summary', 'tags'],
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY

  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY가 설정되지 않았습니다.' },
      { status: 500 }
    )
  }

  let body: SummarizeRequestBody

  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: '요청 본문을 파싱할 수 없습니다.' },
      { status: 400 }
    )
  }

  const { title, content } = body

  if (!content?.trim()) {
    return NextResponse.json(
      { error: '요약할 메모 내용이 없습니다.' },
      { status: 400 }
    )
  }

  try {
    const ai = new GoogleGenAI({ apiKey })

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents: `다음 메모를 분석하여 JSON 형식으로 응답해줘.
- summary: 한국어로 핵심만 3줄 이내로 요약
- tags: 메모 핵심 키워드 태그 최대 5개 (한국어 또는 영어, 짧은 단어)

제목: ${title}
내용:
${content}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema,
      },
    })

    const rawText = response.text

    if (!rawText) {
      return NextResponse.json(
        { error: '요약 결과를 생성하지 못했습니다.' },
        { status: 500 }
      )
    }

    const parsed = JSON.parse(rawText) as { summary: string; tags: unknown }

    const summary = typeof parsed.summary === 'string' ? parsed.summary : ''
    const tags = Array.isArray(parsed.tags)
      ? (parsed.tags as unknown[])
          .filter((t): t is string => typeof t === 'string')
          .slice(0, 5)
      : []

    if (!summary) {
      return NextResponse.json(
        { error: '요약 결과를 생성하지 못했습니다.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ summary, tags })
  } catch (error) {
    console.error('Failed to summarize memo:', error)
    return NextResponse.json(
      { error: '메모 요약 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
