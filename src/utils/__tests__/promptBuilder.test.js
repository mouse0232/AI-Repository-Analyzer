import { describe, it, expect } from 'vitest'
import { buildSimpleAnalysisPrompt, buildDeepAnalysisPrompt, buildSummaryPrompt } from '../promptBuilder'

describe('Prompt Builder', () => {
  const repoInfo = {
    owner: 'vuejs',
    repo: 'vue',
    fullName: 'vuejs/vue',
    description: 'Vue.js is a progressive JavaScript framework',
    language: 'JavaScript'
  }

  describe('buildSimpleAnalysisPrompt', () => {
    it('should include repo info', () => {
      const prompt = buildSimpleAnalysisPrompt(repoInfo, [])
      expect(prompt).toContain('vuejs/vue')
      expect(prompt).toContain('Vue.js is a progressive JavaScript framework')
      expect(prompt).toContain('JavaScript')
    })

    it('should handle empty description', () => {
      const info = { ...repoInfo, description: '' }
      const prompt = buildSimpleAnalysisPrompt(info, [])
      expect(prompt).toContain('无')
    })

    it('should include file contents', () => {
      const fileContents = [
        { path: 'src/index.js', content: 'console.log("hello")' },
        { path: 'README.md', content: '# Vue' }
      ]
      const prompt = buildSimpleAnalysisPrompt(repoInfo, fileContents)
      expect(prompt).toContain('src/index.js')
      expect(prompt).toContain('console.log("hello")')
      expect(prompt).toContain('README.md')
    })

    it('should specify output requirements', () => {
      const prompt = buildSimpleAnalysisPrompt(repoInfo, [])
      expect(prompt).toContain('项目概述')
      expect(prompt).toContain('技术栈')
      expect(prompt).toContain('项目结构')
      expect(prompt).toContain('核心模块')
    })
  })

  describe('buildDeepAnalysisPrompt', () => {
    it('should include module name', () => {
      const prompt = buildDeepAnalysisPrompt(repoInfo, [], 'src/core')
      expect(prompt).toContain('当前分析模块: src/core')
    })

    it('should specify deep analysis requirements', () => {
      const prompt = buildDeepAnalysisPrompt(repoInfo, [], 'src')
      expect(prompt).toContain('模块概述')
      expect(prompt).toContain('核心类/函数')
      expect(prompt).toContain('数据流')
      expect(prompt).toContain('依赖关系')
      expect(prompt).toContain('设计模式')
    })
  })

  describe('buildSummaryPrompt', () => {
    it('should include module analyses', () => {
      const moduleAnalyses = [
        { module: 'src/core', analysis: 'Core module analysis' },
        { module: 'src/runtime', analysis: 'Runtime module analysis' }
      ]
      const prompt = buildSummaryPrompt(repoInfo, moduleAnalyses)
      expect(prompt).toContain('src/core')
      expect(prompt).toContain('Core module analysis')
      expect(prompt).toContain('src/runtime')
      expect(prompt).toContain('Runtime module analysis')
    })

    it('should specify comprehensive output requirements', () => {
      const prompt = buildSummaryPrompt(repoInfo, [])
      expect(prompt).toContain('项目概述')
      expect(prompt).toContain('架构设计')
      expect(prompt).toContain('API 文档')
      expect(prompt).toContain('部署指南')
    })
  })
})
