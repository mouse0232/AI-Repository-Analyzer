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
  'pnpm-lock.yaml',
  '.lock',
  '.min.js',
  '.min.css'
]

const BINARY_EXTENSIONS = [
  '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico',
  '.woff', '.woff2', '.ttf', '.eot',
  '.pdf', '.zip', '.tar', '.gz',
  '.exe', '.dll', '.so', '.dylib',
  '.wasm', '.mp4', '.mp3', '.avi'
]

export function shouldExclude(path) {
  return EXCLUDED_PATHS.some(excluded => 
    path === excluded || path.includes(`/${excluded}/`) || path.startsWith(`${excluded}/`)
  )
}

export function isBinaryFile(path) {
  return BINARY_EXTENSIONS.some(ext => path.toLowerCase().endsWith(ext))
}

export function buildTreeStructure(flatTree) {
  const root = []
  const pathMap = new Map()

  const sortedTree = flatTree
    .filter(item => item.type === 'blob' || item.type === 'tree')
    .sort((a, b) => a.path.localeCompare(b.path))

  for (const item of sortedTree) {
    const parts = item.path.split('/')
    const name = parts[parts.length - 1]
    const isDir = item.type === 'tree'

    const node = {
      path: item.path,
      name,
      type: isDir ? 'dir' : 'file',
      sha: item.sha,
      size: item.size || 0,
      checked: !isDir && !shouldExclude(item.path) && !isBinaryFile(item.path),
      excluded: shouldExclude(item.path) || isBinaryFile(item.path),
      children: isDir ? [] : undefined
    }

    if (parts.length === 1) {
      root.push(node)
      pathMap.set(item.path, node)
    } else {
      const parentPath = parts.slice(0, -1).join('/')
      let parent = pathMap.get(parentPath)

      if (!parent) {
        parent = {
          path: parentPath,
          name: parts[parts.length - 2],
          type: 'dir',
          sha: '',
          size: 0,
          checked: true,
          excluded: false,
          children: []
        }
        pathMap.set(parentPath, parent)

        const grandParentPath = parts.slice(0, -2).join('/')
        if (grandParentPath) {
          const grandParent = pathMap.get(grandParentPath)
          if (grandParent && grandParent.children) {
            grandParent.children.push(parent)
          }
        } else {
          root.push(parent)
        }
      }

      if (parent.children) {
        parent.children.push(node)
      }
    }
  }

  return root
}

export function filterTree(tree) {
  function filterNodes(nodes) {
    return nodes.reduce((acc, node) => {
      if (node.excluded) {
        return acc
      }

      if (node.type === 'dir' && node.children) {
        const filteredChildren = filterNodes(node.children)
        if (filteredChildren.length > 0) {
          acc.push({
            ...node,
            children: filteredChildren
          })
        }
      } else {
        acc.push(node)
      }

      return acc
    }, [])
  }

  return filterNodes(tree)
}

export function countCheckedFiles(tree) {
  let count = 0

  function traverse(nodes) {
    for (const node of nodes) {
      if (node.type === 'file' && node.checked && !node.excluded) {
        count++
      }
      if (node.children) {
        traverse(node.children)
      }
    }
  }

  traverse(tree)
  return count
}

export function getCheckedPaths(tree) {
  const paths = []

  function traverse(nodes) {
    for (const node of nodes) {
      if (node.type === 'file' && node.checked && !node.excluded) {
        paths.push(node.path)
      }
      if (node.children) {
        traverse(node.children)
      }
    }
  }

  traverse(tree)
  return paths
}
