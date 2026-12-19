import { useState } from 'react'
import './createFood.scss'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../Context/useAuth'
import { foodApi, mediaApi } from '../../api/endpoints'
import { errorMessage } from '../../api/client'
import NavbarTwo from '../Common/NavbarTwo/NavbarTwo.jsx'
import { FOOD_PLACEHOLDER } from '../Utils/images'

const EMPTY_STEP = { imageCook: '', descCook: '' }

const CreateFood = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [food, setFood] = useState({
    nameFood: '',
    typeFood: 'Salad',
    imageFood: '',
    support: 'Protein',
    ration: '',
    calo: '',
    mainMaterial: '',
    auxiliaryMaterials: '',
    additives: '',
    cookingMethod: '',
    descFood: '',
    country: 'Việt Nam',
  })
  const [steps, setSteps] = useState([EMPTY_STEP])
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const handleChange = (e) => setFood((prev) => ({ ...prev, [e.target.id]: e.target.value }))

  const upload = async (file, onDone) => {
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      onDone(await mediaApi.uploadImage(file))
    } catch (err) {
      setError(errorMessage(err, 'Không tải được ảnh lên'))
    } finally {
      setUploading(false)
    }
  }

  const updateStep = (index, patch) =>
    setSteps((prev) => prev.map((step, i) => (i === index ? { ...step, ...patch } : step)))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const created = await foodApi.create({
        ...food,
        ration: Number(food.ration),
        calo: Number(food.calo),
        preparationMethods: steps
          .filter((step) => step.descCook.trim())
          .map((step) => ({ descCook: step.descCook.trim(), imageCook: step.imageCook || null })),
      })
      navigate(`/app/menu/${created.id}`)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className='Createfood d-flex flex-column'>
      <NavbarTwo />
      <form className='body-create d-flex flex-row justify-content-between' onSubmit={handleSubmit}>
        <div className='info-food d-flex flex-column'>
          <div className='back d-flex flex-row'>
            <Link className='link d-flex flex-row' to={`/app/user/${user.id}`}>
              <p className='fw-bold d-flex flex-row align-items-center'><span className='material-symbols-outlined'>arrow_back</span>Quay lại</p>
            </Link>
          </div>
          <div className='image-food d-flex flex-column'>
            <img className='border border-dark' src={food.imageFood || FOOD_PLACEHOLDER} alt='Ảnh món ăn' />
            <input className='file border border-dark' type='file' accept='image/jpeg,image/png,image/webp'
              onChange={(e) => upload(e.target.files[0], (url) => setFood((prev) => ({ ...prev, imageFood: url })))} />
          </div>
          <p className='text fw-bold'>Thông tin cơ bản:</p>
          <p>Tên món ăn:</p>
          <input type='text' className='form-control' value={food.nameFood} onChange={handleChange} required maxLength={150} id='nameFood' />

          <div className='support-type d-flex flex-row justify-content-between'>
            <div className='support d-flex flex-column'>
              <p>Hỗ trợ:</p>
              <select className='form-select' value={food.support} onChange={handleChange} id='support'>
                <option value='Tiêu hóa'>Tiêu hóa</option>
                <option value='Protein'>Protein</option>
                <option value='Chất xơ'>Chất xơ</option>
                <option value='Chất đạm'>Chất đạm</option>
              </select>
            </div>
            <div className='type d-flex flex-column'>
              <p>Loại:</p>
              <select className='form-select' value={food.typeFood} onChange={handleChange} id='typeFood'>
                <option value='Đồ uống'>Đồ uống</option>
                <option value='Thức ăn liền'>Thức ăn liền</option>
                <option value='Salad'>Salad</option>
                <option value='Món chính'>Món chính</option>
              </select>
            </div>
          </div>

          <div className='ration d-flex flex-row justify-content-between'>
            <div className='ration-man d-flex flex-column'>
              <p>Khẩu phần (người):</p>
              <input type='number' className='form-control' min={1} max={100} value={food.ration} onChange={handleChange} required id='ration' />
            </div>
          </div>
          <p>Tổng calo của khẩu phần:</p>
          <input type='number' className='form-control' min={0} max={10000} value={food.calo} onChange={handleChange} required id='calo' />
        </div>

        <div className='description-food'>
          <p className='fw-bold'>Mô tả và cách thực hiện:</p>
          <p>Nguyên liệu chính:</p>
          <input type='text' className='form-control' value={food.mainMaterial} onChange={handleChange} required maxLength={1000} id='mainMaterial' />
          <p>Nguyên liệu phụ:</p>
          <input type='text' className='form-control' value={food.auxiliaryMaterials} onChange={handleChange} maxLength={1000} id='auxiliaryMaterials' />
          <p>Phụ gia:</p>
          <input type='text' className='form-control' value={food.additives} onChange={handleChange} maxLength={1000} id='additives' />
          <p>Phương thức chế biến:</p>
          <input type='text' className='form-control' value={food.cookingMethod} onChange={handleChange} maxLength={100} id='cookingMethod' />
          <p>Quốc gia:</p>
          <input type='text' className='form-control' value={food.country} onChange={handleChange} maxLength={100} id='country' />
          <p>Mô tả:</p>
          <textarea className='description form-control' value={food.descFood} onChange={handleChange} maxLength={5000} id='descFood' />
        </div>

        <div className='perform d-flex flex-column'>
          {steps.map((step, index) => (
            <div key={index} className='d-flex flex-column mb-3'>
              <p className='fs-6 fw-bold'>Bước {index + 1}:</p>
              <div className='per d-flex flex-row justify-content-between'>
                <p>Ảnh minh họa:</p>
                <input type='file' className='file' accept='image/jpeg,image/png,image/webp'
                  onChange={(e) => upload(e.target.files[0], (url) => updateStep(index, { imageCook: url }))} />
              </div>
              {step.imageCook && <img src={step.imageCook} alt='' style={{ maxWidth: 160 }} />}
              <textarea className='description form-control' placeholder='Cách thực hiện:' maxLength={2000}
                value={step.descCook} onChange={(e) => updateStep(index, { descCook: e.target.value })} />
            </div>
          ))}
          {steps.length < 50 && (
            <button type='button' className='btn btn-outline-secondary mb-3' onClick={() => setSteps((prev) => [...prev, EMPTY_STEP])}>
              + Thêm bước
            </button>
          )}
          {error && <div className='alert alert-danger' style={{ whiteSpace: 'pre-line' }}>{error}</div>}
          <div className='button-create d-flex flex-row justify-content-end'>
            <button className='btn btn-primary' type='submit' disabled={submitting || uploading}>
              {uploading ? 'Đang tải ảnh...' : submitting ? 'Đang lưu...' : 'Tải lên'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
export default CreateFood
