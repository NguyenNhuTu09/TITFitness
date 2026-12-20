import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom'

import AppShell from './layout/AppShell'
import ProtectedRoute from './Components/Common/ProtectedRoute'
import Loading from './Components/Common/Loading'
import LoginPage from './features/auth/LoginPage'
import RegisterPage from './features/auth/RegisterPage'
import { catalogConfig } from './features/library/catalogConfig'

/** Old links to a food's own page open the library with that food selected. */
const FoodLink = () => {
  const { id } = useParams()
  return <Navigate to={`/app/menu?selected=${id}`} replace />
}
/** Old plan links (/app/user/plan/create/:id) open the new board. */
const PlanLink = () => {
  const { id } = useParams()
  return <Navigate to={`/app/plans/${id}`} replace />
}
const DashboardPage = lazy(() => import('./features/dashboard/DashboardPage'))
const ProfilePage = lazy(() => import('./features/profile/ProfilePage'))
const Discover = lazy(() => import('./Components/Discover/Discover'))
const OnboardingPage = lazy(() => import('./features/onboarding/OnboardingPage'))
const PlansPage = lazy(() => import('./features/plans/PlansPage'))
const PlanBoardPage = lazy(() => import('./features/plans/PlanBoardPage'))
const LibraryPage = lazy(() => import('./features/library/LibraryPage'))
const EditorPage = lazy(() => import('./features/editor/EditorPage'))
const PrivacyPage = lazy(() => import('./features/settings/PrivacyPage'))
const FeedPage = lazy(() => import('./features/feed/FeedPage'))
const NotificationsPage = lazy(() => import('./features/notifications/NotificationsPage'))

const App = () => (
  <BrowserRouter>
      <Suspense fallback={<Loading />}>
      <Routes>
        <Route index element={<Navigate to='/app/home' replace />} />
        <Route path='register' element={<RegisterPage />} />
        <Route path='login' element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path='onboarding' element={<OnboardingPage />} />
          <Route path='app' element={<AppShell />}>
            <Route index element={<Navigate to='home' replace />} />
            <Route path='home' element={<DashboardPage />} />
            <Route path='feed' element={<FeedPage />} />
            <Route path='notifications' element={<NotificationsPage />} />
            <Route path='discover' element={<Discover />} />
            <Route path='menu' element={<LibraryPage key='food' config={catalogConfig.food} />} />
            <Route path='menu/new' element={<EditorPage key='food-new' kind='food' />} />
            <Route path='menu/:id' element={<FoodLink />} />
            <Route path='menu/:id/edit' element={<EditorPage kind='food' />} />
            <Route path='exercises' element={<LibraryPage key='exercise' config={catalogConfig.exercise} />} />
            <Route path='exercises/new' element={<EditorPage key='exercise-new' kind='exercise' />} />
            <Route path='exercises/:id/edit' element={<EditorPage kind='exercise' />} />
            <Route path='user/:id' element={<ProfilePage />} />
            <Route path='user/createfood' element={<Navigate to='/app/menu/new' replace />} />
            <Route path='plans' element={<PlansPage />} />
            <Route path='plans/:id' element={<PlanBoardPage />} />
            <Route path='user/plan' element={<Navigate to='/app/plans' replace />} />
            <Route path='user/plan/create/:id' element={<PlanLink />} />
            <Route path='users/:id' element={<ProfilePage />} />
            <Route path='settings/privacy' element={<PrivacyPage />} />
          </Route>
        </Route>

        <Route path='*' element={<Navigate to='/app/home' replace />} />
      </Routes>
      </Suspense>
  </BrowserRouter>
)
export default App
