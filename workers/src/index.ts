import { Router } from 'itty-router'
import { logAction } from '../../shared/log'
import { Octokit } from '@octokit/rest'

const router = Router()

router.get('/', async () => {
  await logAction({ tool: 'root', method: 'GET' })
  return new Response('OSScillator-X MCP Router 🚀')
})

router.post('/mcp/hello', async (req) => {
  const body = await req.json()
  const name = body.name || 'World'
  await logAction({ tool: 'hello', name })
  return new Response(JSON.stringify({ greeting: `Hello ${name}!` }), {
    headers: { 'Content-Type': 'application/json' },
  })
})

router.post('/mcp/time', async () => {
  const now = new Date().toISOString()
  await logAction({ tool: 'time', now })
  return new Response(JSON.stringify({ now }), {
    headers: { 'Content-Type': 'application/json' },
  })
})

router.post('/mcp/github-issue', async (req, env) => {
  const body = await req.json()
  const { title = 'Auto-created issue', body: issueBody = '' } = body

  const octokit = new Octokit({ auth: env.GITHUB_TOKEN })
  const { data } = await octokit.rest.issues.create({
    owner: env.REPO_OWNER,
    repo: env.REPO_NAME,
    title,
    body: issueBody,
  })

  await logAction({ tool: 'github-issue', issueNumber: data.number, title })

  return new Response(JSON.stringify({ url: data.html_url }), {
    headers: { 'Content-Type': 'application/json' },
  })
})

export default { fetch: router.handle }
