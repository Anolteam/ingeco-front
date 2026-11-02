import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiClientError, apiClient } from './apiClient'

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })

const mockFetch = (response: Response) => {
  const fetchMock = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('apiClient', () => {
  afterEach(() => {
    vi.resetModules()
  })

  it('returns the parsed JSON payload and sets the JSON content type', async () => {
    const fetchMock = mockFetch(jsonResponse({ success: true, data: [1] }))

    const result = await apiClient<{ success: boolean }>('/projects')

    expect(result).toEqual({ success: true, data: [1] })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/v1/projects')
    expect((init.headers as Headers).get('Content-Type')).toBe('application/json')
  })

  it('prefixes endpoints that do not start with a slash', async () => {
    const fetchMock = mockFetch(jsonResponse({}))

    await apiClient('projects')

    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/projects')
  })

  it('keeps custom headers and does not override an existing content type', async () => {
    const fetchMock = mockFetch(jsonResponse({}))

    await apiClient('/projects', {
      headers: { 'Content-Type': 'text/plain', 'X-Test': '1' },
    })

    const headers = fetchMock.mock.calls[0][1].headers as Headers
    expect(headers.get('Content-Type')).toBe('text/plain')
    expect(headers.get('X-Test')).toBe('1')
  })

  it('does not force a content type for FormData bodies', async () => {
    const fetchMock = mockFetch(jsonResponse({}))

    await apiClient('/upload', { method: 'POST', body: new FormData() })

    const headers = fetchMock.mock.calls[0][1].headers as Headers
    expect(headers.has('Content-Type')).toBe(false)
  })

  it('returns null when the response is not JSON', async () => {
    mockFetch(new Response(null, { status: 204 }))

    const result = await apiClient('/projects/1', { method: 'DELETE' })

    expect(result).toBeNull()
  })

  it('throws an ApiClientError using the error field of the payload', async () => {
    mockFetch(jsonResponse({ error: 'Not found', details: { id: '1' } }, 404))

    const promise = apiClient('/projects/1')

    await expect(promise).rejects.toBeInstanceOf(ApiClientError)
    await expect(promise).rejects.toMatchObject({
      name: 'ApiClientError',
      message: 'Not found',
      status: 404,
      details: { id: '1' },
    })
  })

  it('falls back to the message field of the payload', async () => {
    mockFetch(jsonResponse({ message: 'Bad input' }, 422))

    await expect(apiClient('/projects')).rejects.toMatchObject({
      message: 'Bad input',
      status: 422,
    })
  })

  it('falls back to a generic message when the payload has no error info', async () => {
    mockFetch(jsonResponse({}, 400))

    await expect(apiClient('/projects')).rejects.toMatchObject({
      message: 'HTTP error 400',
    })
  })

  it('handles non-JSON error responses', async () => {
    mockFetch(
      new Response('boom', { status: 500, headers: { 'content-type': 'text/plain' } }),
    )

    await expect(apiClient('/projects')).rejects.toMatchObject({
      message: 'HTTP error 500',
      status: 500,
    })
  })

  it('uses VITE_API_URL when it is defined', async () => {
    vi.stubEnv('VITE_API_URL', 'http://example.test/api')
    vi.resetModules()
    const fetchMock = mockFetch(jsonResponse({}))

    const { apiClient: freshClient } = await import('./apiClient')
    await freshClient('/projects')

    expect(fetchMock.mock.calls[0][0]).toBe('http://example.test/api/projects')
  })
})
