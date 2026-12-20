/**
 * Which phases of docs/api/social-v1.yaml the browser mocks, from VITE_MOCK_SOCIAL:
 * a list such as "1,2,3,4" (the phases whose backend has not landed yet), or "all".
 * Empty or missing turns mocking off, so every request goes to the real backend.
 */
export const parseMockPhases = (raw) => {
  const value = String(raw ?? '').trim().toLowerCase()
  if (!value || value === '0' || value === 'false') return []
  if (value === 'all' || value === 'true') return [1, 2, 3, 4]
  return [...new Set(value.split(',').map((part) => Number(part.trim())).filter((n) => n >= 1 && n <= 4))].sort()
}

export const mockPhases = parseMockPhases(import.meta.env.VITE_MOCK_SOCIAL)
