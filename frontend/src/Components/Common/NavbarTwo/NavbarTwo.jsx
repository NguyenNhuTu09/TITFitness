import { useState } from 'react'
import './navbarTwo.scss'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../../Context/useAuth'
import { foodApi } from '../../../api/endpoints'
import { errorMessage } from '../../../api/client'
import { FOOD_PLACEHOLDER, avatarOf, fallbackTo } from '../../Utils/images'
import { bootstrapModal } from '../../Utils/format'

const NavbarTwo = () => {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [error, setError] = useState(null)
  const [searching, setSearching] = useState(false)

  const searchHandler = async (e) => {
    e?.preventDefault()
    const name = query.trim()
    if (!name) return
    setSearching(true)
    setError(null)
    try {
      setResults(await foodApi.search(name))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSearching(false)
    }
  }

  const closeSearch = () => bootstrapModal('search')?.hide()

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className='test-nav d-flex flex-rows justify-content-between'>
      <div className='input-search d-flex flex-rows align-items-center'>
        <span className='material-symbols-outlined'>search</span>
        <p className='title-search' data-bs-toggle='modal' data-bs-target='#search'>Tìm kiếm</p>
      </div>

      <div className='icons d-flex flex-rows align-items-center'>
        <div className='list-setting dropdown'>
          <img src={avatarOf(user)} alt={user.userName} id='dropdownMenuLink' data-bs-toggle='dropdown' />
          <ul className='dropdown-menu'>
            <li>
              <Link className='link-logout' to={`/app/user/${user.id}`}>
                <p className='d-flex flex-row align-items-center'>
                  <span className='material-symbols-outlined'>account_circle</span>Hồ sơ
                </p>
              </Link>
            </li>
            <li>
              <p className='link-logout d-flex flex-row align-items-center' role='button' onClick={handleLogout}>
                <span className='material-symbols-outlined'>logout</span>Đăng xuất
              </p>
            </li>
          </ul>
        </div>
      </div>

      <div className='modal fade search-box' id='search' tabIndex='-1' aria-hidden='true'>
        <div className='modal-dialog modal-fullscreen modal-dialog-scrollable'>
          <div className='modal-content'>
            <div className='modal-body'>
              <form className='search-box d-flex flex-column align-items-center' onSubmit={searchHandler}>
                <div className='nav-search d-flex flex-row align-items-center'>
                  <span className='material-symbols-outlined' data-bs-dismiss='modal'>arrow_back</span>
                  <input type='text' placeholder='Tìm món ăn' value={query} maxLength={100}
                    onChange={(e) => setQuery(e.target.value)} />
                  <span className='material-symbols-outlined' role='button' onClick={searchHandler}>search</span>
                  <span className='material-symbols-outlined' data-bs-dismiss='modal'>close</span>
                </div>
              </form>

              <div className='index d-flex flex-column align-items-center'>
                {searching && <p>Đang tìm...</p>}
                {error && <p className='text-danger'>{error}</p>}
                {results && !searching && (
                  <div className='index-result d-flex flex-row justify-content-between align-items-center'>
                    <p className='title-search'><span>{results.length} kết quả</span></p>
                  </div>
                )}
              </div>

              <div className='result-search d-flex flex-column align-items-center'>
                <div className='result d-flex flex-column'>
                  {results?.map(({ id, imageFood, typeFood, nameFood, calo, mainMaterial, auxiliaryMaterials }) => (
                    <div className='items d-flex flex-rows align-items-center' key={id}>
                      <img src={imageFood || FOOD_PLACEHOLDER} onError={fallbackTo(FOOD_PLACEHOLDER)} alt={nameFood} />
                      <div className='infor d-flex flex-column'>
                        <p className='name'>{nameFood}</p>
                        <p className='calo'>{calo} Calo<span> - {typeFood}</span></p>
                        <p className='main'>{mainMaterial}{auxiliaryMaterials && <span> - {auxiliaryMaterials}</span>}</p>
                      </div>
                      <div className='d-flex flex-row justify-content-end'>
                        <Link className='link' to={`/app/menu/${id}`} onClick={closeSearch}>
                          <span className='material-symbols-outlined'>arrow_forward_ios</span>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
export default NavbarTwo
