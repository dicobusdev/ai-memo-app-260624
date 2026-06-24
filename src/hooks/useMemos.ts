'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { Memo, MemoFormData } from '@/types/memo'
import { memoRepository } from '@/utils/memoRepository'
import { initializeMemos } from '@/utils/seedData'

export const useMemos = () => {
  const [memos, setMemos] = useState<Memo[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')

  // 메모 로드
  useEffect(() => {
    const loadMemos = async () => {
      setLoading(true)
      try {
        await initializeMemos()
      } catch (error) {
        console.error('Migration/initialization failed:', error)
      }
      try {
        const loadedMemos = await memoRepository.getMemos()
        setMemos(loadedMemos)
      } catch (error) {
        console.error('Failed to load memos:', error)
      } finally {
        setLoading(false)
      }
    }

    loadMemos()
  }, [])

  // 메모 생성
  const createMemo = useCallback(async (formData: MemoFormData): Promise<Memo> => {
    const newMemo: Memo = {
      id: uuidv4(),
      ...formData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    setMemos(prev => [newMemo, ...prev])

    try {
      await memoRepository.addMemo(newMemo)
    } catch (error) {
      setMemos(prev => prev.filter(m => m.id !== newMemo.id))
      throw error
    }

    return newMemo
  }, [])

  // 메모 업데이트
  const updateMemo = useCallback(
    async (id: string, formData: MemoFormData): Promise<void> => {
      const existingMemo = memos.find(memo => memo.id === id)
      if (!existingMemo) return

      const updatedMemo: Memo = {
        ...existingMemo,
        ...formData,
        updatedAt: new Date().toISOString(),
      }

      setMemos(prev => prev.map(memo => (memo.id === id ? updatedMemo : memo)))

      try {
        await memoRepository.updateMemo(updatedMemo)
      } catch (error) {
        setMemos(prev => prev.map(memo => (memo.id === id ? existingMemo : memo)))
        throw error
      }
    },
    [memos]
  )

  // 메모 삭제
  const deleteMemo = useCallback(async (id: string): Promise<void> => {
    const deletedMemo = memos.find(m => m.id === id)
    setMemos(prev => prev.filter(memo => memo.id !== id))

    try {
      await memoRepository.deleteMemo(id)
    } catch (error) {
      if (deletedMemo) {
        setMemos(prev => [deletedMemo, ...prev])
      }
      throw error
    }
  }, [memos])

  // 요약 업데이트
  const updateMemoSummary = useCallback(
    async (id: string, summary: string): Promise<void> => {
      setMemos(prev =>
        prev.map(memo => (memo.id === id ? { ...memo, summary } : memo))
      )

      try {
        await memoRepository.updateMemoSummary(id, summary)
      } catch (error) {
        console.error('Failed to save summary:', error)
        throw error
      }
    },
    []
  )

  // 메모 검색
  const searchMemos = useCallback((query: string): void => {
    setSearchQuery(query)
  }, [])

  // 카테고리 필터링
  const filterByCategory = useCallback((category: string): void => {
    setSelectedCategory(category)
  }, [])

  // 특정 메모 가져오기
  const getMemoById = useCallback(
    (id: string): Memo | undefined => {
      return memos.find(memo => memo.id === id)
    },
    [memos]
  )

  // 필터링된 메모 목록
  const filteredMemos = useMemo(() => {
    let filtered = memos

    if (selectedCategory !== 'all') {
      filtered = filtered.filter(memo => memo.category === selectedCategory)
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        memo =>
          memo.title.toLowerCase().includes(query) ||
          memo.content.toLowerCase().includes(query) ||
          memo.tags.some(tag => tag.toLowerCase().includes(query))
      )
    }

    return filtered
  }, [memos, selectedCategory, searchQuery])

  // 모든 메모 삭제
  const clearAllMemos = useCallback(async (): Promise<void> => {
    const backup = [...memos]
    setMemos([])
    setSearchQuery('')
    setSelectedCategory('all')

    try {
      await Promise.all(backup.map(m => memoRepository.deleteMemo(m.id)))
    } catch (error) {
      setMemos(backup)
      throw error
    }
  }, [memos])

  // 통계 정보
  const stats = useMemo(() => {
    const totalMemos = memos.length
    const categoryCounts = memos.reduce(
      (acc, memo) => {
        acc[memo.category] = (acc[memo.category] || 0) + 1
        return acc
      },
      {} as Record<string, number>
    )

    return {
      total: totalMemos,
      byCategory: categoryCounts,
      filtered: filteredMemos.length,
    }
  }, [memos, filteredMemos])

  return {
    memos: filteredMemos,
    allMemos: memos,
    loading,
    searchQuery,
    selectedCategory,
    stats,

    createMemo,
    updateMemo,
    deleteMemo,
    getMemoById,
    updateMemoSummary,

    searchMemos,
    filterByCategory,

    clearAllMemos,
  }
}
