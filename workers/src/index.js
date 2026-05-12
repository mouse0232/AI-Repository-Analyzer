const GITHUB_API_BASE = 'https://api.github.com'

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

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    const path = url.pathname

    if (path.startsWith('/api/github/repos/')) {
      return handleGitHubApi(request, url)
    }

    if (path === '/api/github/suggest-files') {
      return handleSuggestFiles(request)
    }

    return new JSONResponse({ error: 'Not Found' }, { status: 404 })
  }
}

async function handleGitHubApi(request, url) {
  const path = url.pathname.replace('/api/github', '')
  const githubUrl = `${GITHUB_API_BASE}${path}${url.search}`

  const headers = new Headers()
  headers.set('Accept', 'application/vnd.github.v3+json')
  headers.set('User-Agent', 'zread-clone')

  const authHeader = request.headers.get('Authorization')
  if (authHeader) {
    headers.set('Authorization', authHeader)
  }

  try {
    const response = await fetch(githubUrl, {
      method: request.method,
      headers
    })

    const responseHeaders = new Headers()
    responseHeaders.set('Content-Type', response.headers.get('Content-Type') || 'application/json')
    
    const rateLimitRemaining = response.headers.get('X-RateLimit-Remaining')
    const rateLimitReset = response.headers.get('X-RateLimit-Reset')
    if (rateLimitRemaining) {
      responseHeaders.set('X-RateLimit-Remaining', rateLimitRemaining)
    }
    if (rateLimitReset) {
      responseHeaders.set('X-RateLimit-Reset', rateLimitReset)
    }

    const body = await response.text()

    return new Response(body, {
      status: response.status,
      headers: responseHeaders
    })
  } catch (error) {
    return new JSONResponse({
      error: 'GitHub API request failed',
      message: error.message
    }, { status: 502 })
  }
}

async function handleSuggestFiles(request) {
  const { tree, language } = await request.json()

  const suggestedPaths = suggestImportantFiles(tree, language)

  return new JSONResponse({
    suggested: suggestedPaths
  })
}

function suggestImportantFiles(tree, language) {
  const suggestions = []

  function traverse(nodes, depth = 0) {
    for (const node of nodes) {
      if (node.type === 'file' && shouldInclude(node.path)) {
        suggestions.push({
          path: node.path,
          priority: calculatePriority(node.path, node.name, language)
        })
      }
      if (node.children) {
        traverse(node.children, depth + 1)
      }
    }
  }

  traverse(tree)

  return suggestions
    .sort((a, b) => b.priority - a.priority)
    .slice(0, 50)
    .map(s => s.path)
}

function shouldInclude(path) {
  return !EXCLUDED_PATHS.some(excluded => 
    path.includes(excluded) || path.startsWith(excluded)
  )
}

function calculatePriority(path, name, language) {
  let score = 0

  if (name === 'README.md' || name === 'README') score += 100
  if (name === 'package.json') score += 80
  if (name === 'Cargo.toml') score += 80
  if (name === 'go.mod') score += 80
  if (name === 'requirements.txt') score += 80
  if (name === 'pyproject.toml') score += 80
  if (name === 'CMakeLists.txt') score += 80
  if (name === 'Makefile') score += 70
  if (name === 'Dockerfile') score += 70
  if (name === 'docker-compose.yml') score += 70
  if (name === '.github') score += 60
  if (path.startsWith('src/')) score += 50
  if (path.startsWith('lib/')) score += 50
  if (path.startsWith('app/')) score += 50
  if (path.endsWith('.config.js') || path.endsWith('.config.ts')) score += 40
  if (path.endsWith('.json')) score += 30
  if (path.endsWith('.md')) score += 20
  if (path.endsWith('.txt')) score += 10

  const langExtensions = getLanguageExtensions(language)
  if (langExtensions.some(ext => name.endsWith(ext))) {
    score += 60
  }

  return score
}

function getLanguageExtensions(language) {
  const extensions = {
    'javascript': ['.js', '.jsx', '.mjs', '.cjs'],
    'typescript': ['.ts', '.tsx', '.mts', '.cts'],
    'python': ['.py'],
    'go': ['.go'],
    'rust': ['.rs'],
    'java': ['.java'],
    'ruby': ['.rb'],
    'c': ['.c', '.h'],
    'cpp': ['.cpp', '.hpp', '.cc', '.hh'],
    'vue': ['.vue'],
    'svelte': ['.svelte']
  }
  return extensions[language?.toLowerCase()] || []
}

function JSONResponse(data, init = {}) {
  return new Response(JSON.stringify(data), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init.headers
    }
  })
}
