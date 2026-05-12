import { describe, it, expect } from 'vitest'
import { 
  estimateTokens, 
  estimateCodeTokens, 
  estimatePromptTokens,
  canFitInContext,
  calculateMaxFilesPerBatch 
} from '../tokenCounter'

describe('Token Counter', () => {
  describe('estimateTokens', () => {
    it('should estimate English text', () => {
      const text = 'Hello world'
      const tokens = estimateTokens(text)
      expect(tokens).toBeGreaterThan(0)
    })

    it('should estimate Chinese text', () => {
      const text = '你好世界'
      const tokens = estimateTokens(text)
      expect(tokens).toBeGreaterThan(0)
    })

    it('should return 0 for empty text', () => {
      expect(estimateTokens('')).toBe(0)
      expect(estimateTokens(null)).toBe(0)
    })
  })

  describe('estimateCodeTokens', () => {
    it('should estimate code tokens', () => {
      const code = `
function hello() {
  console.log("hello")
}
      `
      const tokens = estimateCodeTokens(code)
      expect(tokens).toBeGreaterThan(0)
    })

    it('should handle empty code', () => {
      expect(estimateCodeTokens('')).toBe(0)
    })
  })

  describe('estimatePromptTokens', () => {
    it('should include system prompt overhead', () => {
      const prompt = 'Hello'
      const tokens = estimatePromptTokens(prompt)
      const baseTokens = estimateTokens(prompt)
      expect(tokens).toBeGreaterThan(baseTokens)
    })
  })

  describe('canFitInContext', () => {
    it('should return true for small content', () => {
      expect(canFitInContext(1000, 1000, 128000)).toBe(true)
    })

    it('should return false for large content', () => {
      expect(canFitInContext(100000, 100000, 128000)).toBe(false)
    })
  })

  describe('calculateMaxFilesPerBatch', () => {
    it('should calculate max files', () => {
      const maxFiles = calculateMaxFilesPerBatch(1000, 128000)
      expect(maxFiles).toBeGreaterThan(1)
    })

    it('should return at least 1', () => {
      const maxFiles = calculateMaxFilesPerBatch(200000, 128000)
      expect(maxFiles).toBe(1)
    })
  })
})
