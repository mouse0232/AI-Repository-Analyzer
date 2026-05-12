const WORKERS_URL = import.meta.env.VITE_WORKERS_URL || 'http://localhost:8787'

export async function fetchRepoInfo(owner, repo, githubToken) {
  const headers = {}
  if (githubToken) {
    headers['Authorization'] = `token ${githubToken}`
  }

  const response = await fetch(`${WORKERS_URL}/api/github/repos/${owner}/${repo}`, {
    headers
  })

  const remaining = response.headers.get('X-RateLimit-Remaining')
  const reset = response.headers.get('X-RateLimit-Reset')

  if (remaining && parseInt(remaining) <= 10) {
    console.warn('GitHub API rate limit approaching', { remaining, reset })
  }

  if (!response.ok) {
    const error = await response.json()
    throw new GitHubError(error.message || 'Failed to fetch repo info', response.status)
  }

  return response.json()
}

export async function fetchRepoTree(owner, repo, githubToken) {
  const headers = {}
  if (githubToken) {
    headers['Authorization'] = `token ${githubToken}`
  }

  const response = await fetch(`${WORKERS_URL}/api/github/repos/${owner}/${repo}/git/trees/main?recursive=1`, {
    headers
  })

  if (response.status === 404) {
    return fetchRepoTreeWithFallback(owner, repo, githubToken)
  }

  const remaining = response.headers.get('X-RateLimit-Remaining')
  if (remaining && parseInt(remaining) <= 10) {
    console.warn('GitHub API rate limit approaching', { remaining })
  }

  if (!response.ok) {
    const error = await response.json()
    throw new GitHubError(error.message || 'Failed to fetch repo tree', response.status)
  }

  return response.json()
}

async function fetchRepoTreeWithFallback(owner, repo, githubToken) {
  const headers = {}
  if (githubToken) {
    headers['Authorization'] = `token ${githubToken}`
  }

  const response = await fetch(`${WORKERS_URL}/api/github/repos/${owner}/${repo}/git/trees/master?recursive=1`, {
    headers
  })

  if (!response.ok) {
    const error = await response.json()
    throw new GitHubError(error.message || 'Failed to fetch repo tree', response.status)
  }

  return response.json()
}

export async function fetchFileContent(owner, repo, path, githubToken) {
  const headers = {}
  if (githubToken) {
    headers['Authorization'] = `token ${githubToken}`
  }

  const response = await fetch(`${WORKERS_URL}/api/github/repos/${owner}/${repo}/contents/${path}`, {
    headers
  })

  if (!response.ok) {
    const error = await response.json()
    throw new GitHubError(error.message || 'Failed to fetch file content', response.status)
  }

  const data = await response.json()
  
  if (data.encoding === 'base64') {
    return atob(data.content)
  }
  
  return data.content || ''
}

export async function getSuggestedFiles(tree, language) {
  const response = await fetch(`${WORKERS_URL}/api/github/suggest-files`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ tree, language })
  })

  if (!response.ok) {
    throw new Error('Failed to get file suggestions')
  }

  const data = await response.json()
  return data.suggested || []
}

export function checkRateLimit(response) {
  const remaining = response.headers.get('X-RateLimit-Remaining')
  const reset = response.headers.get('X-RateLimit-Reset')
  
  return {
    remaining: remaining ? parseInt(remaining) : null,
    reset: reset ? parseInt(reset) : null,
    isApproachingLimit: remaining ? parseInt(remaining) <= 10 : false
  }
}

export class GitHubError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'GitHubError'
    this.status = status
  }
}
