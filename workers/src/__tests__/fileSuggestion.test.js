import { describe, it, expect } from 'vitest'

describe('Workers File Suggestion Logic', () => {
  const EXCLUDED_PATHS = [
    'node_modules',
    'dist',
    'build',
    '.git',
    'vendor',
    'coverage',
    '.DS_Store',
    'package-lock.json',
    'yarn.lock',
    'pnpm-lock.yaml'
  ]

  function shouldInclude(path) {
    return !EXCLUDED_PATHS.some(excluded => 
      path.includes(excluded) || path.startsWith(excluded)
    )
  }

  it('should exclude node_modules paths', () => {
    expect(shouldInclude('node_modules/react/index.js')).toBe(false)
    expect(shouldInclude('src/node_modules/test.js')).toBe(false)
  })

  it('should exclude build and dist paths', () => {
    expect(shouldInclude('dist/bundle.js')).toBe(false)
    expect(shouldInclude('build/output.js')).toBe(false)
  })

  it('should exclude lock files', () => {
    expect(shouldInclude('package-lock.json')).toBe(false)
    expect(shouldInclude('yarn.lock')).toBe(false)
    expect(shouldInclude('pnpm-lock.yaml')).toBe(false)
  })

  it('should include source files', () => {
    expect(shouldInclude('src/index.js')).toBe(true)
    expect(shouldInclude('lib/utils.py')).toBe(true)
    expect(shouldInclude('README.md')).toBe(true)
  })

  it('should include config files', () => {
    expect(shouldInclude('vite.config.js')).toBe(true)
    expect(shouldInclude('package.json')).toBe(true)
  })
})
