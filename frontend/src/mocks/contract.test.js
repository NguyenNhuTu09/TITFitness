import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import Ajv2020 from 'ajv/dist/2020'
import addFormats from 'ajv-formats'
import { parse } from 'yaml'
import { describe, expect, it } from 'vitest'
import { socialApi } from '../api/endpoints'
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
