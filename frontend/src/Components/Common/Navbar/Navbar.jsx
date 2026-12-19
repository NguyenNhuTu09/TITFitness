
import { NavLink, Link, Outlet } from 'react-router-dom'
import './navbar.scss'

import { LOGO_URL } from '../../Utils/images'
import { useAuth } from '../../../Context/useAuth'

const nav_link1 = [
  {
    path: '/app/home',
    icon: <span className="material-symbols-outlined">grid_view</span>,
    text: 'Trang chủ'
  },
  {
    path: '/app/menu',
    icon: <span className="material-symbols-outlined">lunch_dining</span>,
    text: 'Thực đơn'
  },
]

const nav_link2 = [
  {
    path: '/app/discover',
    icon: <span className="material-symbols-outlined">insert_chart</span>,
    text: 'Theo dõi'
  },
]

const Navbar = () => {
  const { user } = useAuth()
  return (
    <>
    <div className='Navbar d-flex flex-column align-items-center justify-content-between'>
     <div className='nav-1 d-flex flex-column'>
 
        <div className='logo d-flex flex-column align-items-center'>
          <div className='d-flex flex-rows align-items-center'>
            <img src={LOGO_URL} alt='TITFitness' />
            <p className='logo_name'>TITFitness</p> 
          </div>
        </div>
        <div className='create d-flex flex-column' id="dropdownMenuButton1" data-bs-toggle="dropdown" aria-expanded="false">
          <div className='d-flex flex-rows align-items-center'>
            <span className="material-symbols-outlined">add</span>
            <p>Tải lên</p>
          </div>
        </div>

        <ul className="dropdown-menu" aria-labelledby="dropdownMenuButton1">
            <li><Link className='dropdown-item' to='/app/user/plan'>Kế hoạch</Link></li>
            <li><Link className='dropdown-item' to='/app/user/createfood'>Món ăn</Link></li>
          </ul>
        <div className='nav-menu d-flex flex-column align-items-center'>
          {
            nav_link1.map((item, index) => (
              <li className='nav_item' key={index}>
                    <NavLink to={item.path} className={navClass => navClass.isActive ? 'active_link d-flex flex-row' : 'd-flex flex-row'}>{item.icon} <p>{item.text}</p></NavLink>
              </li>
            ))
          }
          {
            nav_link2.map((item, index) => (
              <li className='nav_item' key={index}>
                    <NavLink to={item.path} className={navClass => navClass.isActive ? 'active_link d-flex flex-row' : 'd-flex flex-row'}>{item.icon} <p>{item.text}</p></NavLink>
              </li>
            ))
          }

          {/* <hr/> */}
          <li className='nav_item'>
            <NavLink className={navClass => navClass.isActive ? 'active_link d-flex flex-row' : 'd-flex flex-row'} 
                to={`/app/user/${user.id}`}><span className="material-symbols-outlined">account_circle</span><p>Hồ sơ</p></NavLink>
          </li>
          {/* <li className='nav_item'>
            <NavLink className={navClass => navClass.isActive ? 'active_link d-flex flex-row' : 'd-flex flex-row'} 
                to={`/app/user/plan`}><span class="material-symbols-outlined">new_window
                </span><p>Kế hoạch</p></NavLink>
          </li> */}
        </div>
     </div>
        <div className='item-other d-flex flex-column align-items-center'>
          <p className='help d-flex flex-row align-items-center'><span className="material-symbols-outlined">help</span>Trợ giúp</p>
        </div>
    </div>
    
    <Outlet/>
    </>
  )
}
export default Navbar
