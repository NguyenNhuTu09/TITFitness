import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import Ajv2020 from 'ajv/dist/2020'
import addFormats from 'ajv-formats'
import { parse } from 'yaml'
import { describe, expect, it } from 'vitest'
import { exerciseApi, foodApi, planApi, socialApi } from '../api/endpoints'
import { useMockServer } from '../test/mockServer'

// The mocks must answer exactly what docs/api/social-v1.yaml promises, so the screens built on them work with the backend.
const contract = parse(readFileSync(resolve(__dirname, '../../../docs/api/social-v1.yaml'), 'utf8'))
const ajv = new Ajv2020({ strict: false, allErrors: true })
addFormats(ajv)
ajv.addSchema({ ...contract, $id: 'social' })

const expectSchema = (name, value) => {
  const validate = ajv.getSchema(`social#/components/schemas/${name}`)
  const ok = validate(value)
  expect(ok, JSON.stringify(validate.errors, null, 2)).toBe(true)
}

describe('social mocks follow the contract (phase 1)', () => {
  useMockServer()

  it('profile of someone else, of a private account and of myself', async () => {
    expectSchema('ProfileResponse', await socialApi.profile('mock-user-2'))
    const locked = await socialApi.profile('mock-user-12')
    expectSchema('ProfileResponse', locked)
    expect(locked.canView.foods).toBe(false)
    const me = await socialApi.profile('u1')
    expectSchema('ProfileResponse', me)
    expect(me.relationship.self).toBe(true)
  })

  it('follow and unfollow change the counts', async () => {
    const before = (await socialApi.profile('mock-user-2')).counts.followers
    const followed = await socialApi.follow('mock-user-2')
    expectSchema('FollowResult', followed)
    expect(followed).toEqual({ followState: 'FOLLOWING', followerCount: before + 1 })
    expect(await socialApi.follow('mock-user-2')).toEqual(followed) // idempotent
    expect((await socialApi.profile('u1')).counts.following).toBe(1)
    expect(await socialApi.unfollow('mock-user-2')).toEqual({ followState: 'NONE', followerCount: before })
  })

  it('a private account answers PENDING', async () => {
    expect((await socialApi.follow('mock-user-12')).followState).toBe('PENDING')
  })

  it('following myself is a 400', async () => {
    await expect(socialApi.follow('u1')).rejects.toMatchObject({ response: { status: 400 } })
  })

  it('follow lists are cursor pages and filter by name', async () => {
    const first = await socialApi.followers('mock-user-2', { size: 2 })
    expectSchema('UserCardPage', first)
    expect(first.items).toHaveLength(2)
    expect(first.hasNext).toBe(true)
    const second = await socialApi.followers('mock-user-2', { size: 2, cursor: first.nextCursor })
    expectSchema('UserCardPage', second)
    expect(second.items[0].id).not.toBe(first.items[0].id)

    const found = await socialApi.following('mock-user-1', { q: 'quan' })
    expect(found.items.map((card) => card.userName)).toEqual(['minhquan'])
  })

  it('hidden follow lists are a 403', async () => {
    await expect(socialApi.followers('mock-user-6')).rejects.toMatchObject({ response: { status: 403 } })
  })

  it('privacy settings round-trip', async () => {
    const settings = await socialApi.privacy()
    expectSchema('PrivacySettings', settings)
    const changed = { ...settings, showBody: true, defaultVisibility: { ...settings.defaultVisibility, food: 'FOLLOWERS' } }
    expect(await socialApi.updatePrivacy(changed)).toEqual(changed)
    expect(await socialApi.privacy()).toEqual(changed)
  })
})

describe('social mocks follow the contract (phase 2)', () => {
  useMockServer()

  it('plans of a user: FOLLOWERS ones only after following', async () => {
    const before = await socialApi.userPlans('mock-user-2')
    expectSchema('PlanPage', before)
    expect(before.items.map((p) => p.visibility)).toEqual(['PUBLIC'])
    expect(before.items[0]).toMatchObject({ mine: false, doneCount: 0, progress: 0 })
    await socialApi.follow('mock-user-2')
    expect((await socialApi.userPlans('mock-user-2')).items.map((p) => p.visibility).sort()).toEqual(['FOLLOWERS', 'PUBLIC'])
  })

  it('someone else\'s plan is read only: no ticks, no day notes', async () => {
    const { items: [shared] } = await socialApi.userPlans('mock-user-1')
    expectSchema('PlanResponse', await planApi.findById(shared.id))
    const days = await planApi.findDays(shared.id)
    days.forEach((day) => expectSchema('DayPlanResponse', day))
    expect(days.flatMap((d) => d.items).every((i) => !i.done && !i.skipped)).toBe(true)
    expect(days.every((d) => d.note === null)).toBe(true)
  })

  it('a private plan of someone else is a 404', async () => {
    await expect(planApi.findById('mock-plan-3')).rejects.toMatchObject({ response: { status: 404 } })
  })

  it('"Dùng kế hoạch này" makes a private copy and counts it', async () => {
    const source = await planApi.findById('mock-plan-1')
    const copy = await planApi.duplicate('mock-plan-1', { dayStart: '2027-01-04' })
    expectSchema('PlanResponse', copy)
    expect(copy).toMatchObject({ mine: true, visibility: 'PRIVATE', dayStart: '2027-01-04', copiedFrom: { planId: 'mock-plan-1' } })
    expect((await planApi.findById('mock-plan-1')).copyCount).toBe(source.copyCount + 1)
    expect((await planApi.findMine()).map((p) => p.id)).toContain(copy.id)
  })

  it('foods of an author carry visibility; FOLLOWERS ones need a follow', async () => {
    const page = await foodApi.find({ author: 'mock-user-2' })
    page.items.forEach((item) => expectSchema('FoodSummary', item))
    expect(page.items.some((item) => item.visibility === 'FOLLOWERS')).toBe(false)
    await socialApi.follow('mock-user-2')
    const after = await foodApi.find({ author: 'mock-user-2' })
    expect(after.items.some((item) => item.visibility === 'FOLLOWERS')).toBe(true)
    expect(after.items.some((item) => item.visibility === 'PRIVATE')).toBe(false)
    const exercises = await exerciseApi.find({ author: 'mock-user-2' })
    exercises.items.forEach((item) => expectSchema('ExerciseSummary', item))
  })

  it('the library never lists FOLLOWERS items', async () => {
    await socialApi.follow('mock-user-2')
    const library = await foodApi.find({})
    expect(library.items.every((item) => item.visibility === 'PUBLIC')).toBe(true)
  })
})

describe('social mocks follow the contract (phase 3)', () => {
  useMockServer()

  it('the feed has posts of people I follow only, newest first, and filters by type', async () => {
    expect((await socialApi.feed()).items).toEqual([])
    await socialApi.follow('mock-user-1')
    await socialApi.follow('mock-user-2')
    const page = await socialApi.feed({ size: 5 })
    expectSchema('FeedPage', page)
    expect(page.items).toHaveLength(5)
    expect(page.hasNext).toBe(true)
    expect(page.items.every((item) => ['mock-user-1', 'mock-user-2'].includes(item.author.id))).toBe(true)
    const times = page.items.map((item) => item.createdAt)
    expect([...times].sort().reverse()).toEqual(times)
    const plans = await socialApi.feed({ type: 'PLAN' })
    expect(plans.items.every((item) => item.type === 'PLAN' && item.plan)).toBe(true)
    // Following mock-user-2 shows their FOLLOWERS plan too, never a PRIVATE one.
    expect(plans.items.map((item) => item.plan.visibility).sort()).toEqual(['FOLLOWERS', 'PUBLIC', 'PUBLIC'])
  })

  it('Khám phá lists public plans, most copied first', async () => {
    const page = await socialApi.explorePlans({ sort: 'POPULAR' })
    expectSchema('PlanPage', page)
    expect(page.items.every((plan) => plan.visibility === 'PUBLIC')).toBe(true)
    const counts = page.items.map((plan) => plan.copyCount)
    expect([...counts].sort((a, b) => b - a)).toEqual(counts)
  })

  it('suggestions are people I do not follow yet', async () => {
    await socialApi.follow('mock-user-3')
    const cards = await socialApi.suggestions(20)
    cards.forEach((card) => expectSchema('UserCard', card))
    expect(cards.map((card) => card.id)).not.toContain('mock-user-3')
    expect(cards.map((card) => card.id)).not.toContain('u1')
  })
})

describe('social mocks follow the contract (phase 4)', () => {
  useMockServer()

  it('notifications are a cursor page, newest first, and reading them lowers the unread count', async () => {
    const page = await socialApi.notifications({ size: 5 })
    expectSchema('NotificationPage', page)
    const times = page.items.map((n) => n.createdAt)
    expect(times).toEqual([...times].sort().reverse())
    const unread = await socialApi.unreadCount()
    expect(unread).toBeGreaterThan(0)
    const first = page.items.find((n) => !n.read)
    await socialApi.markRead([first.id])
    expect(await socialApi.unreadCount()).toBe(unread - 1)
    await socialApi.markRead()
    expect(await socialApi.unreadCount()).toBe(0)
  })

  it('a private account gets follow requests to accept or decline', async () => {
    const privacy = await socialApi.privacy()
    await socialApi.updatePrivacy({ ...privacy, privateAccount: true })
    const requests = await socialApi.followRequests()
    expectSchema('UserCardPage', requests)
    expect(requests.items.map((card) => card.id)).toEqual(expect.arrayContaining(['mock-user-10', 'mock-user-11']))
    const followersBefore = (await socialApi.profile('u1')).counts.followers
    await socialApi.acceptRequest('mock-user-10')
    await socialApi.declineRequest('mock-user-11')
    expect((await socialApi.followRequests()).items).toHaveLength(0)
    expect((await socialApi.profile('u1')).counts.followers).toBe(followersBefore + 1)
    await expect(socialApi.acceptRequest('mock-user-11')).rejects.toMatchObject({ response: { status: 404 } })
  })

  it('blocking ends follows both ways, hides content and lists the account', async () => {
    await socialApi.follow('mock-user-2')
    await socialApi.block('mock-user-2')
    const blocked = await socialApi.profile('mock-user-2')
    expectSchema('ProfileResponse', blocked)
    expect(blocked.relationship).toMatchObject({ blocked: true, followState: 'NONE', followsYou: false })
    expect(blocked.canView.foods).toBe(false)
    const list = await socialApi.blocks()
    expectSchema('UserCardPage', list)
    expect(list.items.map((card) => card.id)).toEqual(['mock-user-2'])
    expect((await socialApi.feed()).items.every((item) => item.author.id !== 'mock-user-2')).toBe(true)

    await socialApi.unblock('mock-user-2')
    expect((await socialApi.blocks()).items).toHaveLength(0)
    expect((await socialApi.profile('mock-user-2')).relationship.blocked).toBe(false)
  })

  it('blocking myself is a 400', async () => {
    await expect(socialApi.block('u1')).rejects.toMatchObject({ response: { status: 400 } })
  })
})
