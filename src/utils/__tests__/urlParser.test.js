import { describe, it, expect } from 'vitest'
import { parseGitHubUrl, isValidGitHubUrl } from '../urlParser'

describe('URL Parser', () => {
  describe('parseGitHubUrl', () => {
    it('should parse HTTPS URLs', () => {
      const result = parseGitHubUrl('https://github.com/vuejs/vue')
      expect(result).toEqual({
        owner: 'vuejs',
        repo: 'vue'
      })
    })

    it('should parse HTTP URLs', () => {
      const result = parseGitHubUrl('http://github.com/facebook/react')
      expect(result).toEqual({
        owner: 'facebook',
        repo: 'react'
      })
    })

    it('should parse SSH URLs', () => {
      const result = parseGitHubUrl('git@github.com:torvalds/linux.git')
      expect(result).toEqual({
        owner: 'torvalds',
        repo: 'linux'
      })
    })

    it('should parse simple owner/repo format', () => {
      const result = parseGitHubUrl('microsoft/typescript')
      expect(result).toEqual({
        owner: 'microsoft',
        repo: 'typescript'
      })
    })

    it('should handle URLs with query parameters', () => {
      const result = parseGitHubUrl('https://github.com/owner/repo?tab=readme')
      expect(result).toEqual({
        owner: 'owner',
        repo: 'repo'
      })
    })

    it('should handle URLs with trailing slashes', () => {
      const result = parseGitHubUrl('https://github.com/owner/repo/')
      expect(result).toEqual({
        owner: 'owner',
        repo: 'repo'
      })
    })

    it('should return null for invalid URLs', () => {
      expect(parseGitHubUrl('not-a-github-url')).toBe(null)
      expect(parseGitHubUrl('https://gitlab.com/owner/repo')).toBe(null)
      expect(parseGitHubUrl('')).toBe(null)
    })
  })

  describe('isValidGitHubUrl', () => {
    it('should return true for valid URLs', () => {
      expect(isValidGitHubUrl('https://github.com/owner/repo')).toBe(true)
      expect(isValidGitHubUrl('microsoft/typescript')).toBe(true)
    })

    it('should return false for invalid URLs', () => {
      expect(isValidGitHubUrl('invalid')).toBe(false)
      expect(isValidGitHubUrl('')).toBe(false)
    })
  })
})
