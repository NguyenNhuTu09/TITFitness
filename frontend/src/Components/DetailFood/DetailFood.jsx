import { useState } from 'react'
import './detailFood.scss'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../Context/useAuth'
import { foodApi } from '../../api/endpoints'
import { errorMessage } from '../../api/client'
import useFetch from '../Hooks/useFetch'
import Loading from '../Common/Loading'
import NavbarTwo from '../Common/NavbarTwo/NavbarTwo.jsx'
import { FOOD_PLACEHOLDER, avatarOf, fallbackTo } from '../Utils/images'

const DetailFood = () => {
  const navigate = useNavigate()
  const { id } = useParams()
  const { user } = useAuth()
  const { data: food, loading, error, setData: setFood } = useFetch(() => foodApi.findById(id), [id])
  const [showSteps, setShowSteps] = useState(false)
  const [actionError, setActionError] = useState(null)

  const liked = Boolean(food?.likedByMe)
  const saved = Boolean(food?.savedByMe)

  // The API answers with the new counts and the caller's own state, so the icons always match the server.
  const react = async (action) => {
    setActionError(null)
    try {
      const result = await action(id)
      setFood((prev) => ({
        ...prev,
        likeCount: result.likeCount,
        saveCount: result.saveCount,
        likedByMe: result.liked,
        savedByMe: result.saved,
      }))
    } catch (err) {
      setActionError(errorMessage(err))
    }
  }
  const handleLike = () => react(liked ? foodApi.unlike : foodApi.like)
  const handleSave = () => react(saved ? foodApi.unsave : foodApi.save)

  const handleDelete = async () => {
    if (!window.confirm('Xóa món ăn này?')) return
    try {
      await foodApi.remove(id)
      navigate('/app/menu', { replace: true })
    } catch (err) {
      setActionError(errorMessage(err))
    }
  }

  const isOwner = food?.author?.id === user.id || user.role === 'ADMIN'

  return (
    <div className='DetailFood d-flex flex-column'>
      <NavbarTwo />
      <p className='title-back d-flex flex-row align-items-center' role='button' onClick={() => navigate(-1)}>
        <span className='material-symbols-outlined'>arrow_back</span>Quay lại
      </p>
      {loading && <Loading />}
      {error && <p className='text-danger p-3'>{error}</p>}
      {food && (
        <div className='body-detail d-flex flex-row justify-content-between'>
          <div className='body-detail-food d-flex flex-column'>
            <div className='body-food d-flex flex-row'>
              <img src={food.imageFood || FOOD_PLACEHOLDER} onError={fallbackTo(FOOD_PLACEHOLDER)} alt={food.nameFood} />
              <div className='detail-food d-flex flex-column'>
                <div className='reviews d-flex flex-row align-items-center justify-content-between'>
                  <p className='name-food'>{food.nameFood}</p>
                  <div className='review-food d-flex flex-rows align-items-center'>
                    <p className='like d-flex flex-rows align-items-center'>
                      <span className='material-symbols-outlined' role='button' onClick={handleLike}
                        style={{ color: liked ? '#e0245e' : undefined, fontVariationSettings: liked ? "'FILL' 1" : undefined }}
                        title={liked ? 'Bỏ thích' : 'Thích'}>favorite</span>
                      {food.likeCount}
                    </p>
                    <p className='save d-flex flex-rows align-items-center'>
                      <span className='material-symbols-outlined' role='button' onClick={handleSave}
                        style={{ color: saved ? '#4682A9' : undefined, fontVariationSettings: saved ? "'FILL' 1" : undefined }}
                        title={saved ? 'Bỏ lưu' : 'Lưu'}>bookmark</span>
                      {food.saveCount}
                    </p>
                  </div>
                </div>
                {actionError && <p className='text-danger'>{actionError}</p>}
                <div className='ration d-flex flex-column'>
                  <p className='ration-calo d-flex flex-row justify-content-between'>Khẩu phần:<span>{food.ration}</span></p>
                  <p className='total-calo d-flex flex-row justify-content-between'>Tổng calo:<span>{food.calo}</span></p>
                </div>
                <p className='main-food'>Nguyên liệu chính: <span>{food.mainMaterial}</span></p>
                <p className='auxiliary-food'>Nguyên liệu phụ: <span>{food.auxiliaryMaterials}</span></p>
                <p className='additives'>Phụ gia: <span>{food.additives}</span></p>
                <p className='support'>Hỗ trợ: <span>{food.support}</span></p>
                <p className='type'>Loại thực phẩm: <span>{food.typeFood}</span></p>
                {food.country && <p className='type'>Quốc gia: <span>{food.country}</span></p>}
                {food.cookingMethod && <p className='type'>Chế biến: <span>{food.cookingMethod}</span></p>}
              </div>
            </div>

            <div className='desc-food d-flex flex-column'>
              <p className='title-desc'>Mô tả chi tiết:</p>
              <textarea className='form-control note' disabled value={food.descFood ?? ''} />
              {food.preparationMethods.length > 0 && (
                <>
                  <button type='button' onClick={() => setShowSteps((v) => !v)}>
                    {showSteps ? 'Ẩn cách thực hiện' : 'Cách thực hiện'}
                  </button>
                  {showSteps && (
                    <ol className='mt-3'>
                      {food.preparationMethods.map((step, index) => (
                        <li key={index} className='mb-2'>
                          {step.imageCook && <img src={step.imageCook} alt='' style={{ maxWidth: 200, display: 'block' }} />}
                          {step.descCook}
                        </li>
                      ))}
                    </ol>
                  )}
                </>
              )}
              {isOwner && (
                <button type='button' className='btn btn-outline-danger mt-3' onClick={handleDelete}>Xóa món ăn</button>
              )}
            </div>
          </div>
          {food.author && (
            <div className='author-food d-flex flex-column'>
              <div className='infor-author d-flex flex-row align-items-center'>
                <img src={avatarOf(food.author)} alt={food.author.userName} />
                <div className='name-author d-flex flex-column'>
                  <p className='name'>{food.author.lastFirstName}</p>
                  <p className='id'>{food.author.userName}</p>
                  <Link to={food.author.id === user.id ? `/app/user/${user.id}` : `/app/users/${food.author.id}`}>
                    <button type='button'>Xem hồ sơ</button>
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
export default DetailFood
