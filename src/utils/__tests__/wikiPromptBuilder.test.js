import { describe, it, expect } from 'vitest'
import { buildWikiCompilePrompt, buildWikiQueryPrompt } from '../promptBuilder'

describe('Wiki Prompt Builder', () => {
  const repoInfo = {
    owner: 'vuejs',
    repo: 'vue',
    fullName: 'vuejs/vue',
    description: 'Vue.js is a progressive JavaScript framework',
    language: 'JavaScript'
  }

  describe('buildWikiCompilePrompt', () => {
    it('should include repo info', () => {
      const prompt = buildWikiCompilePrompt(repoInfo, [])
      expect(prompt).toContain('vuejs/vue')
      expect(prompt).toContain('Vue.js is a progressive JavaScript framework')
      expect(prompt).toContain('JavaScript')
    })

    it('should include file contents with truncation', () => {
      const longContent = 'x'.repeat(3000)
      const fileContents = [
        { path: 'src/index.js', content: longContent }
      ]
      const prompt = buildWikiCompilePrompt(repoInfo, fileContents)
      expect(prompt).toContain('src/index.js')
      expect(prompt).toContain('文件过长，已截断')
    })

    it('should specify wiki compilation requirements', () => {
      const prompt = buildWikiCompilePrompt(repoInfo, [])
      expect(prompt).toContain('项目概述')
      expect(prompt).toContain('技术栈')
      expect(prompt).toContain('架构设计')
      expect(prompt).toContain('核心模块详解')
      expect(prompt).toContain('API 参考')
      expect(prompt).toContain('关键概念')
    })

    it('should emphasize compactness', () => {
      const prompt = buildWikiCompilePrompt(repoInfo, [])
      expect(prompt).toContain('原始代码 token 的 20-30%')
      expect(prompt).toContain('避免冗余')
    })
  })

  describe('buildWikiQueryPrompt', () => {
    it('should include wiki content and question', () => {
      const wikiContent = '# Test Wiki\n\nThis is test content'
      const question = 'What is this project about?'
      const prompt = buildWikiQueryPrompt(wikiContent, question)
      expect(prompt).toContain('# Test Wiki')
      expect(prompt).toContain('What is this project about?')
    })

    it('should specify query requirements', () => {
      const prompt = buildWikiQueryPrompt('# Wiki', 'Test question')
      expect(prompt).toContain('基于 Wiki 内容回答')
      expect(prompt).toContain('不要编造不存在的信息')
      expect(prompt).toContain('Wiki 中未包含此信息')
    })
  })
})
