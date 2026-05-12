import { describe, it, expect, beforeEach, vi } from 'vitest'
import { checkRateLimit, GitHubError } from '../githubProxy'

describe('GitHub Proxy Utils', () => {
  describe('checkRateLimit', () => {
    it('should parse rate limit headers correctly', () => {
      const mockResponse = {
        headers: new Headers({
          'X-RateLimit-Remaining': '45',
          'X-RateLimit-Reset': '1620000000'
        })
      }

      const result = checkRateLimit(mockResponse)
      expect(result.remaining).toBe(45)
      expect(result.reset).toBe(1620000000)
      expect(result.isApproachingLimit).toBe(false)
    })

    it('should detect approaching rate limit', () => {
      const mockResponse = {
        headers: new Headers({
          'X-RateLimit-Remaining': '5',
          'X-RateLimit-Reset': '1620000000'
        })
      }

      const result = checkRateLimit(mockResponse)
      expect(result.remaining).toBe(5)
      expect(result.isApproachingLimit).toBe(true)
    })

    it('should handle missing headers', () => {
      const mockResponse = {
        headers: new Headers()
      }

      const result = checkRateLimit(mockResponse)
      expect(result.remaining).toBe(null)
      expect(result.reset).toBe(null)
      expect(result.isApproachingLimit).toBe(false)
    })
  })

  describe('GitHubError', () => {
    it('should create error with message and status', () => {
      const error = new GitHubError('Not Found', 404)
      expect(error.message).toBe('Not Found')
      expect(error.status).toBe(404)
      expect(error.name).toBe('GitHubError')
    })

    it('should be instance of Error', () => {
      const error = new GitHubError('Test', 500)
      expect(error).toBeInstanceOf(Error)
    })
  })
})
