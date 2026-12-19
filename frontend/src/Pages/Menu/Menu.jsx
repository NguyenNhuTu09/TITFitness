import { useMemo, useState } from 'react'
import './menu.scss'
import { Link } from 'react-router-dom'
import NavbarTwo from '../../Components/Common/NavbarTwo/NavbarTwo.jsx'
import Loading from '../../Components/Common/Loading'
import useFetch from '../../Components/Hooks/useFetch'
import { foodApi } from '../../api/endpoints'
import { FOOD_PLACEHOLDER, fallbackTo } from '../../Components/Utils/images'

const NEEDS = {
  'Giảm cân': (food) => food.calo <= 400,
  'Tăng cân': (food) => food.calo >= 600,
  'Thể hình': (food) => /protein|đạm/i.test(`${food.support} ${food.typeFood}`),
  Healthy: (food) => /salad|rau|trái cây|healthy/i.test(`${food.nameFood} ${food.typeFood} ${food.mainMaterial}`),
}

const unique = (values) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'))

const Menu = () => {
  const { data: foods, loading, error } = useFetch(() => foodApi.findAll(), [], [])
  const [filters, setFilters] = useState({ sort: '', maxCalo: '', country: '', support: '', typeFood: '', mainMaterial: '' })
  const [need, setNeed] = useState(null)

  const options = useMemo(() => ({
    country: unique(foods.map((f) => f.country)),
    support: unique(foods.map((f) => f.support)),
    typeFood: unique(foods.map((f) => f.typeFood)),
  }), [foods])

  const visibleFoods = useMemo(() => {
    const list = foods.filter((food) =>
      (!filters.maxCalo || food.calo <= Number(filters.maxCalo)) &&
      (!filters.country || food.country === filters.country) &&
      (!filters.support || food.support === filters.support) &&
      (!filters.typeFood || food.typeFood === filters.typeFood) &&
      (!filters.mainMaterial || food.mainMaterial?.toLowerCase().includes(filters.mainMaterial.toLowerCase())) &&
      (!need || NEEDS[need](food)))
    if (filters.sort === 'desc') list.sort((a, b) => b.likeCount - a.likeCount)
    if (filters.sort === 'asc') list.sort((a, b) => a.likeCount - b.likeCount)
    return list
  }, [foods, filters, need])

  const setFilter = (e) => setFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }))

  const select = (name, label, className, values) => (
    <div className='search-filter d-flex flex-row align-items-center justify-content-between'>
      <select className={`select-items ${className}`} name={name} value={filters[name]} onChange={setFilter} aria-label={label}>
        <option value=''>{label}</option>
        {values.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </div>
  )
  const pairs = (values) => values.map((v) => [v, v])

  return (
    <div className='Menu d-flex flex-column'>
      <NavbarTwo />
      <div className='menu-list d-flex flex-column'>
        <div className='title-menu d-flex flex-column'>
          <p className='main-menu'>Thực đơn</p>
          <div className='new-menu d-flex flex-rows'>
            <Link className='link' to='/app/user/createfood'>
              <p className='new d-flex flex-rows align-items-center'><span className='material-symbols-outlined'>add</span>Tải lên</p>
            </Link>
          </div>
        </div>
        <div className='nav-search-menu d-flex flex-column'>
          <p className='title-1 fs-6'>Tìm kiếm lọc theo:</p>
          <div className='search-other d-flex flex-row'>
            {select('sort', 'Lượt yêu thích', 'select-sequence', [['desc', 'Cao đến thấp'], ['asc', 'Thấp đến cao']])}
            {select('maxCalo', 'Lượng Calo (tối đa)', 'select-calo', pairs(['200', '300', '400', '600']))}
            {select('country', 'Quốc gia', 'select-country', pairs(options.country))}
            {select('support', 'Cung cấp', 'select-nutrition', pairs(options.support))}
            {select('typeFood', 'Phân loại', 'select-food', pairs(options.typeFood))}
            <div className='search-filter d-flex flex-row align-items-center justify-content-between'>
              <input className='select-items select-final' name='mainMaterial' placeholder='Nguyên liệu chính'
                value={filters.mainMaterial} onChange={setFilter} />
            </div>
          </div>
          <p className='title-2'>Lựa chọn theo nhu cầu:</p>
          <div className='object-select d-flex flex-row align-items-center'>
            {Object.keys(NEEDS).map((name) => (
              <p key={name} role='button' onClick={() => setNeed(need === name ? null : name)}
                style={need === name ? { background: '#4682A9', color: 'white' } : undefined}>{name}</p>
            ))}
          </div>
        </div>

        {loading && <Loading text='Đang tải danh sách món ăn' />}
        {error && <p className='text-danger p-3'>{error}</p>}
        {!loading && !error && visibleFoods.length === 0 && <p className='p-3'>Chưa có món ăn nào phù hợp.</p>}

        <div className='foods-array d-flex flex-row'>
          {visibleFoods.map(({ id, imageFood, typeFood, nameFood, calo, likeCount }) => (
            <div className='food-items-final d-flex flex-column justify-content-between' key={id}>
              <div className='infor-food d-flex flex-row justify-content-between'>
                <div className='image-food'>
                  <img src={imageFood || FOOD_PLACEHOLDER} onError={fallbackTo(FOOD_PLACEHOLDER)} alt={nameFood} />
                </div>
                <div className='infor d-flex flex-column'>
                  <div className='d-flex flex-row justify-content-end'><p className='name-food fw-bold'>{nameFood}</p></div>
                  <div className='d-flex flex-row justify-content-end'><p className='calo-food'><span>{calo}</span>Calo</p></div>
                  <div className='d-flex flex-row justify-content-end'><p className='type-food'>{typeFood}</p></div>
                  <div className='d-flex flex-row justify-content-end'>
                    <p className='like-food d-flex flex-row align-items-center'>{likeCount}<span className='material-symbols-outlined like'>favorite</span></p>
                  </div>
                </div>
              </div>
              <div className='control-food d-flex flex-rows align-items-center'>
                <Link className='link d-flex flex-row align-items-center' to={`/app/menu/${id}`}>Chi tiết
                  <span className='material-symbols-outlined'>navigate_next</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
export default Menu
