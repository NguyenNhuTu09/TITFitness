import { QueryClient } from '@tanstack/react-query'

/** Errors the user can't fix by trying again: retrying them only delays the error message. */
const NO_RETRY = new Set([400, 401, 403, 404, 409, 422])

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
      retry: (failureCount, error) => !NO_RETRY.has(error?.response?.status) && failureCount < 2,
    },
    mutations: { retry: false },
  },
})
