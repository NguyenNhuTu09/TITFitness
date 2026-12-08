import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../Context/useAuth'
import Loading from './Loading'

/** Renders the nested routes only for a logged-in user; otherwise sends them to /login. */
const ProtectedRoute = () => {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Loading text='Đang tải...' />
  if (!user) return <Navigate to='/login' replace state={{ from: location }} />
  return <Outlet />
}
export default ProtectedRoute
