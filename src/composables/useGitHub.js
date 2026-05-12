import { ref } from 'vue'
import { fetchRepoInfo, fetchRepoTree, fetchFileContent, GitHubError } from '../utils/githubProxy'
import { parseGitHubUrl } from '../utils/urlParser'
import { filterTree, buildTreeStructure } from '../utils/fileFilter'

export function useGitHub() {
  const repoInfo = ref(null)
  const fileTree = ref([])
  const loading = ref(false)
  const error = ref(null)
  const rateLimit = ref({
    remaining: null,
    reset: null,
    isApproachingLimit: false
  })

  async function loadRepoInfo(owner, repo, githubToken) {
    loading.value = true
    error.value = null

    try {
      const info = await fetchRepoInfo(owner, repo, githubToken)
      repoInfo.value = {
        owner,
        repo,
        fullName: info.full_name,
        description: info.description || '',
        language: info.language || 'Unknown',
        stars: info.stargazers_count || 0,
        forks: info.forks_count || 0,
        updatedAt: info.updated_at
      }
    } catch (e) {
      error.value = e.message
      throw e
    } finally {
      loading.value = false
    }

    return repoInfo.value
  }

  async function loadFileTree(owner, repo, githubToken) {
    loading.value = true
    error.value = null

    try {
      const treeData = await fetchRepoTree(owner, repo, githubToken)
      fileTree.value = buildTreeStructure(treeData.tree)
      fileTree.value = filterTree(fileTree.value)
    } catch (e) {
      error.value = e.message
      throw e
    } finally {
      loading.value = false
    }

    return fileTree.value
  }

  async function loadFileContent(owner, repo, path, githubToken) {
    try {
      const content = await fetchFileContent(owner, repo, path, githubToken)
      return content
    } catch (e) {
      throw new GitHubError(`Failed to load ${path}: ${e.message}`, e.status)
    }
  }

  return {
    repoInfo,
    fileTree,
    loading,
    error,
    rateLimit,
    loadRepoInfo,
    loadFileTree,
    loadFileContent,
    parseGitHubUrl
  }
}
