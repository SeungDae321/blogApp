async function parseJson(response) {
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.error || '요청에 실패했습니다.')
  }
  return data
}

export async function suggestTopics(seed) {
  const response = await fetch('/api/topics/suggest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ seed, count: 5 }),
  })
  return parseJson(response)
}

export async function selectTopic(sessionId, suggestionId) {
  const response = await fetch(`/api/topics/${sessionId}/select`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ suggestionId }),
  })
  return parseJson(response)
}

export async function generateScript(sessionId) {
  const response = await fetch(`/api/topics/${sessionId}/script`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })
  return parseJson(response)
}

export async function updateScript(sessionId, script) {
  const response = await fetch(`/api/topics/${sessionId}/script`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(script),
  })
  return parseJson(response)
}

export async function approveScript(sessionId) {
  const response = await fetch(`/api/topics/${sessionId}/script/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })
  return parseJson(response)
}

export async function searchAssets(sessionId, query) {
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  const response = await fetch(
    `/api/topics/${sessionId}/assets/search?${params.toString()}`
  )
  return parseJson(response)
}

export async function uploadAsset(sessionId, file) {
  const form = new FormData()
  form.append('file', file)
  const response = await fetch(`/api/topics/${sessionId}/assets/upload`, {
    method: 'POST',
    body: form,
  })
  return parseJson(response)
}

export async function selectAsset(sessionId, payload) {
  const response = await fetch(`/api/topics/${sessionId}/assets/select`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  return parseJson(response)
}

export async function generateVideo(sessionId) {
  const response = await fetch(`/api/topics/${sessionId}/video`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })
  return parseJson(response)
}

export async function approveVideo(sessionId) {
  const response = await fetch(`/api/topics/${sessionId}/video/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })
  return parseJson(response)
}
