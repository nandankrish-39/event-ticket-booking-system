export async function api(path, { token, body, method = 'GET' } = {}) {
  const headers = {
    Accept: 'application/json'
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  const response = await fetch(`/api${path}`, {
    method,
    headers,
    ...(body !== undefined
      ? { body: JSON.stringify(body) }
      : {})
  })

  const data = response.status === 204
    ? null
    : await response.json()

  if (!response.ok) {
    const message = Array.isArray(data?.detail)
      ? data.detail.map(item => item.msg).join('. ')
      : data?.detail || 'Something went wrong.'

    const error = new Error(message)
    error.status = response.status
    throw error
  }

  return data
}
