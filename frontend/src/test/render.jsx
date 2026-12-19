import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'

import { AuthContext } from '../Context/useAuth'
import { ToastProvider } from '../ui'

export const testUser = { id: 'u1', userName: 'minhanh', lastFirstName: 'Nguyễn Minh Anh', role: 'User', email: 'minhanh@test' }

/** Shows the current URL so a test can check where a page navigated to. */
const LocationProbe = () => {
  const location = useLocation()
  return <output data-testid='location'>{location.pathname + location.search}</output>
}

/**
 * Renders `ui` inside the app's providers: a fresh query cache (no retries), the auth context, toasts and a
 * router at `route`. `path` is the route pattern the element is mounted on, so useParams works.
 */
export const renderWithProviders = (ui, { route = '/', path = '*', auth = {} } = {}) => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  const authValue = { user: testUser, loading: false, login: async () => {}, logout: () => {}, reloadUser: async () => {}, ...auth }
  return {
    user: userEvent.setup(),
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider value={authValue}>
          <ToastProvider>
            <MemoryRouter initialEntries={[route]}>
              <Routes>
                <Route path={path} element={ui} />
                <Route path='*' element={null} />
              </Routes>
              <LocationProbe />
            </MemoryRouter>
          </ToastProvider>
        </AuthContext.Provider>
      </QueryClientProvider>,
    ),
  }
}
