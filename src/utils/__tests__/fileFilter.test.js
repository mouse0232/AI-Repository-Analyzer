import { describe, it, expect } from 'vitest'
import { shouldExclude, isBinaryFile, buildTreeStructure, filterTree, countCheckedFiles, getCheckedPaths } from '../fileFilter'

describe('File Filter', () => {
  describe('shouldExclude', () => {
    it('should exclude node_modules', () => {
      expect(shouldExclude('node_modules/react/index.js')).toBe(true)
      expect(shouldExclude('src/node_modules/test.js')).toBe(true)
    })

    it('should exclude dist and build', () => {
      expect(shouldExclude('dist/bundle.js')).toBe(true)
      expect(shouldExclude('build/output.js')).toBe(true)
    })

    it('should exclude lock files', () => {
      expect(shouldExclude('package-lock.json')).toBe(true)
      expect(shouldExclude('yarn.lock')).toBe(true)
    })

    it('should include source files', () => {
      expect(shouldExclude('src/index.js')).toBe(false)
      expect(shouldExclude('README.md')).toBe(false)
      expect(shouldExclude('lib/utils.py')).toBe(false)
    })
  })

  describe('isBinaryFile', () => {
    it('should detect binary files', () => {
      expect(isBinaryFile('image.png')).toBe(true)
      expect(isBinaryFile('font.woff2')).toBe(true)
      expect(isBinaryFile('archive.zip')).toBe(true)
    })

    it('should not detect text files as binary', () => {
      expect(isBinaryFile('index.js')).toBe(false)
      expect(isBinaryFile('README.md')).toBe(false)
      expect(isBinaryFile('style.css')).toBe(false)
    })
  })

  describe('buildTreeStructure', () => {
    it('should build tree from flat list', () => {
      const flatTree = [
        { path: 'src', type: 'tree', sha: 'abc123', size: 0 },
        { path: 'src/index.js', type: 'blob', sha: 'def456', size: 100 },
        { path: 'README.md', type: 'blob', sha: 'ghi789', size: 200 }
      ]

      const result = buildTreeStructure(flatTree)
      expect(result).toHaveLength(2)
      expect(result[0].name).toBe('README.md')
      expect(result[1].name).toBe('src')
      expect(result[1].children).toHaveLength(1)
      expect(result[1].children[0].name).toBe('index.js')
    })

    it('should mark binary files as excluded', () => {
      const flatTree = [
        { path: 'image.png', type: 'blob', sha: 'abc123', size: 50000 }
      ]

      const result = buildTreeStructure(flatTree)
      expect(result[0].excluded).toBe(true)
      expect(result[0].checked).toBe(false)
    })
  })

  describe('filterTree', () => {
    it('should remove excluded nodes', () => {
      const tree = [
        {
          path: 'node_modules',
          name: 'node_modules',
          type: 'dir',
          excluded: true,
          checked: false,
          children: []
        },
        {
          path: 'src',
          name: 'src',
          type: 'dir',
          excluded: false,
          checked: true,
          children: [
            {
              path: 'src/index.js',
              name: 'index.js',
              type: 'file',
              excluded: false,
              checked: true
            }
          ]
        }
      ]

      const result = filterTree(tree)
      expect(result).toHaveLength(1)
      expect(result[0].name).toBe('src')
    })
  })

  describe('countCheckedFiles', () => {
    it('should count only checked non-excluded files', () => {
      const tree = [
        {
          path: 'src',
          name: 'src',
          type: 'dir',
          excluded: false,
          checked: true,
          children: [
            { path: 'src/index.js', name: 'index.js', type: 'file', excluded: false, checked: true },
            { path: 'src/utils.js', name: 'utils.js', type: 'file', excluded: false, checked: false }
          ]
        },
        {
          path: 'test',
          name: 'test',
          type: 'dir',
          excluded: false,
          checked: true,
          children: [
            { path: 'test/index.test.js', name: 'index.test.js', type: 'file', excluded: false, checked: true }
          ]
        }
      ]

      expect(countCheckedFiles(tree)).toBe(2)
    })
  })

  describe('getCheckedPaths', () => {
    it('should return paths of checked non-excluded files', () => {
      const tree = [
        {
          path: 'src',
          name: 'src',
          type: 'dir',
          excluded: false,
          checked: true,
          children: [
            { path: 'src/index.js', name: 'index.js', type: 'file', excluded: false, checked: true },
            { path: 'src/utils.js', name: 'utils.js', type: 'file', excluded: false, checked: false }
          ]
        }
      ]

      const paths = getCheckedPaths(tree)
      expect(paths).toEqual(['src/index.js'])
    })
  })
})
