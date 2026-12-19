import { describe, expect, it } from 'vitest'
import { editorConfig, newStep, splitTags, suggestionsFrom, toggleTag } from './editorConfig'

describe('tags', () => {
  it('splits and toggles comma-separated tags, ignoring case', () => {
    expect(splitTags(' Chân,  mông ,')).toEqual(['Chân', 'mông'])
    expect(toggleTag('Chân, mông', 'Bụng')).toBe('Chân, mông, Bụng')
    expect(toggleTag('Chân, Mông', 'mông')).toBe('Chân')
    expect(toggleTag('', 'Vai')).toBe('Vai')
  })

  it('suggests library values first, without repeats', () => {
    expect(suggestionsFrom([{ value: 'Salad', count: 3 }, { value: 'Súp', count: 1 }], ['Món chính', 'Salad']))
      .toEqual(['Salad', 'Súp', 'Món chính'])
    expect(suggestionsFrom(undefined, ['Cardio'])).toEqual(['Cardio'])
  })
})

describe('food form', () => {
  const { empty, fromItem, toBody } = editorConfig.food

  it('turns the form into a FoodRequest: numbers, trimmed text, nulls for blanks, no empty steps', () => {
    const form = {
      ...empty(),
      nameFood: '  Salad gà ', typeFood: 'Salad', ration: '2', calo: '760', mainMaterial: 'Ức gà', additives: '  ',
      steps: [newStep(' Luộc gà ', 'https://img/1.jpg'), newStep('   '), newStep('Trộn')],
    }
    expect(toBody(form)).toEqual({
      nameFood: 'Salad gà',
      typeFood: 'Salad',
      imageFood: null,
      support: null,
      ration: 2,
      calo: 760,
      mainMaterial: 'Ức gà',
      auxiliaryMaterials: null,
      additives: null,
      cookingMethod: null,
      descFood: null,
      country: 'Việt Nam',
      preparationMethods: [
        { descCook: 'Luộc gà', imageCook: 'https://img/1.jpg' },
        { descCook: 'Trộn', imageCook: null },
      ],
    })
  })

  it('round-trips an existing food', () => {
    const food = {
      nameFood: 'Phở bò', typeFood: 'Thức ăn liền', imageFood: 'https://img/pho.jpg', support: 'Chất đạm', ration: 1,
      calo: 450, mainMaterial: 'Bánh phở, thịt bò', auxiliaryMaterials: 'Hành lá', additives: 'Nước mắm',
      cookingMethod: 'Hầm', descFood: 'Món nước', country: 'Việt Nam',
      preparationMethods: [{ descCook: 'Hầm xương', imageCook: null }],
    }
    expect(toBody(fromItem(food))).toEqual(food)
  })

  it('starts an item with no steps with one empty step', () => {
    expect(fromItem({ nameFood: 'x', preparationMethods: [] }).steps).toHaveLength(1)
  })
})

describe('exercise form', () => {
  it('leaves reps empty for timed exercises', () => {
    const { empty, toBody } = editorConfig.exercise
    const body = toBody({ ...empty(), nameExer: 'Plank', typeExer: 'Core', time: '5', calo: '35', ration: '' })
    expect(body).toMatchObject({ nameExer: 'Plank', time: 5, calo: 35, ration: null, difficulty: 'Dễ', processing: [] })
  })
})
