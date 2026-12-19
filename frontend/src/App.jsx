import { Suspense, lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom'

import AppShell from './layout/AppShell'
import ProtectedRoute from './Components/Common/ProtectedRoute'
import Loading from './Components/Common/Loading'
import Login from './Pages/Login/Login'
import Register from './Pages/Register/Register'
import { catalogConfig } from './features/library/catalogConfig'

/** Old links to a food's own page open the library with that food selected. */
const FoodLink = () => {
  const { id } = useParams()
  return <Navigate to={`/app/menu?selected=${id}`} replace />
}
const CreateFood = lazy(() => import('./Components/CreateFood/CreateFood'))
const Home = lazy(() => import('./Pages/Home/Home'))
const User = lazy(() => import('./Pages/User/User'))
const Discover = lazy(() => import('./Components/Discover/Discover'))
const SearchUser = lazy(() => import('./Components/SearchUser/SearchUser'))
const CreatePlan = lazy(() => import('./Components/CreatePlan/CreatePlan'))
const CreatePlanTwo = lazy(() => import('./Components/CreatePlanTwo/CreatePlanTwo'))
const LibraryPage = lazy(() => import('./features/library/LibraryPage'))

const App = () => (
  <BrowserRouter>
      <Suspense fallback={<Loading />}>
      <Routes>
        <Route index element={<Navigate to='/app/home' replace />} />
        <Route path='register' element={<Register />} />
        <Route path='login' element={<Login />} />

        <Route element={<ProtectedRoute />}>
          <Route path='app' element={<AppShell />}>
            <Route index element={<Navigate to='home' replace />} />
            <Route path='home' element={<Home />} />
            <Route path='discover' element={<Discover />} />
            <Route path='menu' element={<LibraryPage key='food' config={catalogConfig.food} />} />
            <Route path='menu/:id' element={<FoodLink />} />
            <Route path='exercises' element={<LibraryPage key='exercise' config={catalogConfig.exercise} />} />
            <Route path='user/:id' element={<User />} />
            <Route path='user/createfood' element={<CreateFood />} />
            <Route path='user/plan' element={<CreatePlan />} />
            <Route path='user/plan/create/:id' element={<CreatePlanTwo />} />
            <Route path='users/:id' element={<SearchUser />} />
          </Route>
        </Route>

        <Route path='*' element={<Navigate to='/app/home' replace />} />
      </Routes>
      </Suspense>
  </BrowserRouter>
)
export default App
