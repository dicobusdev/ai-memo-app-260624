/**
 * 기존 태그를 유지하면서 AI 추천 태그를 최대 maxTotal개까지 병합한다.
 * - 소문자 기준으로 중복 제거
 * - 기존 태그가 maxTotal개 이상이면 그대로 반환
 */
export function mergeTags(
  existing: string[],
  suggested: string[],
  maxTotal = 5
): string[] {
  if (existing.length >= maxTotal) return existing

  const existingLower = new Set(existing.map(t => t.toLowerCase()))
  const toAdd: string[] = []

  for (const tag of suggested) {
    const trimmed = tag.trim()
    if (!trimmed) continue
    if (existingLower.has(trimmed.toLowerCase())) continue

    toAdd.push(trimmed)
    existingLower.add(trimmed.toLowerCase())

    if (existing.length + toAdd.length >= maxTotal) break
  }

  return [...existing, ...toAdd]
}
