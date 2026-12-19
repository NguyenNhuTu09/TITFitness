import { screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { exerciseApi, foodApi, mediaApi } from '../../api/endpoints'
import { renderWithProviders, testUser } from '../../test/render'
import EditorPage from './EditorPage'

const facets = { types: [{ value: 'Salad', count: 8 }], countries: [{ value: 'Việt Nam', count: 20 }], calories: [] }

beforeEach(() => {
  vi.spyOn(foodApi, 'facets').mockResolvedValue(facets)
  vi.spyOn(exerciseApi, 'facets').mockResolvedValue({ types: [], difficulties: [], calories: [] })
})

describe('EditorPage – new food', () => {
  it('walks the three steps, uploads an image and creates the food', async () => {
    vi.spyOn(mediaApi, 'uploadImage').mockResolvedValue('https://cdn.test/salad.jpg')
    const create = vi.spyOn(foodApi, 'create').mockImplementation(async (body) => ({ id: 'f9', ...body }))
    const { user } = renderWithProviders(<EditorPage kind='food' />, { route: '/app/menu/new', path: '/app/menu/new' })

    // Step 1: the browser's own validation keeps the user here until the required fields are filled.
    await user.click(screen.getByRole('button', { name: /Tiếp tục/ }))
    expect(screen.getByLabelText('Tên món')).toBeInvalid()
    await user.type(screen.getByLabelText('Tên món'), 'Salad ức gà')
    await user.type(screen.getByLabelText('Loại món'), 'Salad')
    const file = new File(['png'], 'salad.png', { type: 'image/png' })
    await user.upload(document.querySelector('input[type=file]'), file)
    await waitFor(() => expect(mediaApi.uploadImage).toHaveBeenCalledWith(file))
    await user.click(screen.getByRole('button', { name: /Tiếp tục/ }))

    // Step 2: total calories with a per-person hint.
    await user.clear(screen.getByLabelText('Khẩu phần (người)'))
    await user.type(screen.getByLabelText('Khẩu phần (người)'), '2')
    await user.type(screen.getByLabelText('Tổng calo (kcal)'), '760')
    expect(screen.getByText('≈ 380 kcal mỗi người')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Nguyên liệu chính'), 'Ức gà, xà lách')
    await user.click(screen.getByRole('button', { name: 'Protein' }))
    await user.click(screen.getByRole('button', { name: /Tiếp tục/ }))

    // Step 3: steps, then publish.
    await user.type(screen.getByRole('textbox', { name: 'Bước nấu 1' }), 'Luộc gà, xé nhỏ')
    await user.click(screen.getByRole('button', { name: /Đăng món ăn/ }))

    await waitFor(() => expect(create).toHaveBeenCalledOnce())
    expect(create.mock.calls[0][0]).toMatchObject({
      nameFood: 'Salad ức gà',
      typeFood: 'Salad',
      imageFood: 'https://cdn.test/salad.jpg',
      ration: 2,
      calo: 760,
      support: 'Protein',
      mainMaterial: 'Ức gà, xà lách',
      preparationMethods: [{ descCook: 'Luộc gà, xé nhỏ', imageCook: null }],
    })
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/app/menu?selected=f9'))
    expect(await screen.findByText('Đã đăng Salad ức gà')).toBeInTheDocument()
  })

  it('shows the server validation message and stays on the form', async () => {
    vi.spyOn(foodApi, 'create').mockRejectedValue({ response: { status: 400, data: { errors: { calo: 'must be less than or equal to 10000' } } } })
    const { user } = renderWithProviders(<EditorPage kind='food' />, { route: '/app/menu/new', path: '/app/menu/new' })
    await user.type(screen.getByLabelText('Tên món'), 'Món thử')
    await user.type(screen.getByLabelText('Loại món'), 'Salad')
    await user.click(screen.getByRole('button', { name: /Tiếp tục/ }))
    await user.type(screen.getByLabelText('Tổng calo (kcal)'), '500')
    await user.type(screen.getByLabelText('Nguyên liệu chính'), 'Gạo')
    await user.click(screen.getByRole('button', { name: /Tiếp tục/ }))
    await user.click(screen.getByRole('button', { name: /Đăng món ăn/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('calo: must be less than or equal to 10000')
    expect(screen.getByTestId('location')).toHaveTextContent('/app/menu/new')
  })
})

describe('EditorPage – edit', () => {
  const exercise = {
    id: 'e1', nameExer: 'Plank', typeExer: 'Core', difficulty: 'Dễ', calo: 30, time: 5, ration: null,
    support: 'Bụng', processing: [{ descProcess: 'Chống khuỷu tay', imageProcess: null }], author: { id: testUser.id },
  }

  it('prefills the form and saves changes with update', async () => {
    vi.spyOn(exerciseApi, 'findById').mockResolvedValue(exercise)
    const update = vi.spyOn(exerciseApi, 'update').mockImplementation(async (id, body) => ({ id, ...body }))
    const { user } = renderWithProviders(<EditorPage kind='exercise' />, { route: '/app/exercises/e1/edit', path: '/app/exercises/:id/edit' })

    const name = await screen.findByLabelText('Tên bài tập')
    expect(name).toHaveValue('Plank')
    await user.clear(name)
    await user.type(name, 'Plank nghiêng')
    await user.click(screen.getByText('Khó'))
    await user.click(screen.getByRole('button', { name: /Tiếp tục/ }))
    await user.click(screen.getByRole('button', { name: /Tiếp tục/ }))
    expect(screen.getByRole('textbox', { name: 'Bước tập 1' })).toHaveValue('Chống khuỷu tay')
    await user.click(screen.getByRole('button', { name: /Lưu thay đổi/ }))

    await waitFor(() => expect(update).toHaveBeenCalledWith('e1', expect.objectContaining({ nameExer: 'Plank nghiêng', difficulty: 'Khó', time: 5 })))
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/app/exercises?selected=e1'))
  })

  it("does not let other users edit someone else's exercise", async () => {
    vi.spyOn(exerciseApi, 'findById').mockResolvedValue({ ...exercise, author: { id: 'someone-else' } })
    renderWithProviders(<EditorPage kind='exercise' />, { route: '/app/exercises/e1/edit', path: '/app/exercises/:id/edit' })
    expect(await screen.findByText('Bạn không sửa được bài tập này')).toBeInTheDocument()
    expect(screen.queryByLabelText('Tên bài tập')).not.toBeInTheDocument()
  })

  it('lets an admin edit anyone’s exercise', async () => {
    vi.spyOn(exerciseApi, 'findById').mockResolvedValue({ ...exercise, author: { id: 'someone-else' } })
    renderWithProviders(<EditorPage kind='exercise' />, {
      route: '/app/exercises/e1/edit', path: '/app/exercises/:id/edit', auth: { user: { ...testUser, role: 'Admin' } },
    })
    expect(await screen.findByLabelText('Tên bài tập')).toHaveValue('Plank')
  })
})
