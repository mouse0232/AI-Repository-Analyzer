export function parseGitHubUrl(url) {
  const patterns = [
    /^https?:\/\/github\.com\/([^\/]+)\/([^\/\?#]+)/,
    /^git@github\.com:([^\/]+)\/([^\/\.]+)/,
    /^([^\/]+)\/([^\/]+)$/
  ]

  for (const pattern of patterns) {
    const match = url.trim().match(pattern)
    if (match) {
      return {
        owner: match[1],
        repo: match[2].replace(/\.git$/, '')
      }
    }
  }

  return null
}

export function isValidGitHubUrl(url) {
  return parseGitHubUrl(url) !== null
}
