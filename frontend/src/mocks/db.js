/**
 * In-memory data behind the social mocks (docs/api/social-v1.yaml). Following someone really changes the counts,
 * so a whole flow can be tried before the backend has it. A page reload starts over.
 *
 * Mock people have fixed ids (mock-user-1 ... mock-user-12). Real accounts (the logged-in user, authors of real
 * foods) are added the first time a handler sees them, with their name from the real GET /users/{id}.
 */

import { createContent, dayResponse } from './content'

const MINUTE = 60_000
const NOW = Date.now()
const ago = (minutes) => new Date(NOW - minutes * MINUTE).toISOString()

const DEFAULT_PRIVACY = {
  privateAccount: false,
  defaultVisibility: { food: 'PUBLIC', exercise: 'PUBLIC', plan: 'PRIVATE' },
  showFollowLists: true,
  showBody: false,
}

const PEOPLE = [
  ['ngocanh.fit', 'Trần Ngọc Anh', 'Huấn luyện viên cá nhân. Ăn sạch, tập đều, ngủ đủ.', 'LOSE_WEIGHT', 160, 54],
  ['minhquan', 'Lê Minh Quân', 'Tập tạ 5 buổi/tuần, đang bulk.', 'GAIN_MUSCLE', 175, 72],
  ['thuha.yoga', 'Phạm Thu Hà', 'Yoga mỗi sáng 🌿', 'MAINTAIN', 158, 50],
  ['duc.runner', 'Nguyễn Văn Đức', 'Chạy bộ 10 km mỗi cuối tuần.', 'LOSE_WEIGHT', 170, 68],
  ['bepcualinh', 'Hoàng Mỹ Linh', 'Nấu món Việt ít dầu mỡ cho cả nhà.', 'MAINTAIN', 162, 55],
  ['khoa.gym', 'Vũ Đăng Khoa', null, 'GAIN_MUSCLE', 178, 80],
  ['maianh', 'Đỗ Mai Anh', 'Giảm 8 kg trong 6 tháng, chia sẻ thực đơn mỗi tuần.', 'LOSE_WEIGHT', 155, 52],
  ['tuan.calis', 'Bùi Anh Tuấn', 'Calisthenics, không cần phòng gym.', 'GAIN_MUSCLE', 168, 63],
  ['hanh.nutri', 'Ngô Hồng Hạnh', 'Chuyên gia dinh dưỡng.', 'MAINTAIN', 160, 53],
  ['phong.cycling', 'Đặng Thanh Phong', 'Đạp xe 40 km cuối tuần.', 'MAINTAIN', 172, 66],
  ['vy.pilates', 'Lý Tường Vy', 'Pilates và ăn chay.', 'LOSE_WEIGHT', 163, 57],
  ['son.private', 'Trịnh Hoàng Sơn', 'Tài khoản riêng tư.', 'GAIN_MUSCLE', 180, 77],
]

const mockId = (n) => `mock-user-${n}`

export const isMockUser = (id) => typeof id === 'string' && id.startsWith('mock-user-')

const createState = () => {
  const users = new Map()
  PEOPLE.forEach(([userName, lastFirstName, bio, goal, heightCm, weightKg], i) => {
    const n = i + 1
    users.set(mockId(n), {
      id: mockId(n),
      userName,
      lastFirstName,
      avatar: null,
      bio,
      body: { goal, heightCm, weightKg },
      createdAt: ago(60 * 24 * (200 - n * 9)),
      privacy: {
        ...DEFAULT_PRIVACY,
        privateAccount: n === 12,
        showFollowLists: n !== 6,
        showBody: n % 3 === 1,
      },
      content: { foods: 0, exercises: 0, plans: 0, likesReceived: 0 }, // counted from db.content (contentCounts)
    })
  })

  // Who follows whom among the mock people: each follows the next three, so lists and counts differ per person.
  const follows = []
  let minutes = 10
  for (let a = 1; a <= 12; a += 1) {
    for (let step = 1; step <= 3; step += 1) {
      const b = ((a + step - 1) % 12) + 1
      if (b !== 12) follows.push({ follower: mockId(a), followee: mockId(b), status: 'ACTIVE', createdAt: ago((minutes += 97)) })
    }
  }
  // Two pending requests to the private account.
  follows.push({ follower: mockId(1), followee: mockId(12), status: 'PENDING', createdAt: ago(30) })
  follows.push({ follower: mockId(4), followee: mockId(12), status: 'PENDING', createdAt: ago(45) })

  return { users, follows, blocks: [], content: createContent(users), notifications: [], seq: 0 }
}

let state = createState()

/** Fresh data, for tests. */
export const resetDb = () => {
  state = createState()
}

export const db = {
  get users() { return state.users },
  get follows() { return state.follows },
  get blocks() { return state.blocks },
  get content() { return state.content },
  get notifications() { return state.notifications },
}

/**
 * Makes sure a real account exists in the mock data. The first time, a few mock people follow it, so its
 * follower list is not empty. `info` is { userName, lastFirstName, avatar } from the real API, when known.
 */
export const ensureUser = (id, info = {}) => {
  let user = state.users.get(id)
  if (!user) {
    user = {
      id,
      userName: info.userName ?? 'nguoidung',
      lastFirstName: info.lastFirstName ?? null,
      avatar: info.avatar ?? null,
      bio: info.bio ?? null,
      body: info.body ?? null,
      createdAt: info.createdAt ?? ago(60 * 24 * 30),
      privacy: structuredClone(DEFAULT_PRIVACY),
      content: { foods: 0, exercises: 0, plans: 0, likesReceived: 0 },
      real: true,
    }
    state.users.set(id, user)
    ;[1, 2, 3, 5, 7].forEach((n, i) => {
      state.follows.push({ follower: mockId(n), followee: id, status: 'ACTIVE', createdAt: ago(60 * (i + 1)) })
      addNotification(id, { type: 'FOLLOW', actorId: mockId(n), createdAt: ago(60 * (i + 1)), read: i > 1, silent: true })
    })
    const food = state.content.foods[0]
    addNotification(id, { type: 'LIKE_FOOD', actorId: mockId(4), target: { type: 'FOOD', id: food.id, title: food.nameFood, image: null }, createdAt: ago(25), silent: true })
    const plan = state.content.plans[0]
    addNotification(id, { type: 'PLAN_COPIED', actorId: mockId(9), target: { type: 'PLAN', id: plan.id, title: plan.planName, image: null }, createdAt: ago(300), read: true, silent: true })
  } else if (info.userName) {
    Object.assign(user, { userName: info.userName, lastFirstName: info.lastFirstName ?? null, avatar: info.avatar ?? null })
  }
  return user
}

const findFollow = (follower, followee) => state.follows.find((f) => f.follower === follower && f.followee === followee)

export const followState = (viewerId, userId) => {
  const follow = findFollow(viewerId, userId)
  if (!follow) return 'NONE'
  return follow.status === 'ACTIVE' ? 'FOLLOWING' : 'PENDING'
}

export const isBlocked = (blocker, blocked) => state.blocks.some((b) => b.blocker === blocker && b.blocked === blocked)

export const followers = (userId) =>
  state.follows.filter((f) => f.followee === userId && f.status === 'ACTIVE').sort((a, b) => b.createdAt.localeCompare(a.createdAt))

export const following = (userId) =>
  state.follows.filter((f) => f.follower === userId && f.status === 'ACTIVE').sort((a, b) => b.createdAt.localeCompare(a.createdAt))

/** Follows (or asks to, for a private account). Returns the new FollowState. */
export const follow = (viewerId, userId) => {
  const existing = findFollow(viewerId, userId)
  if (existing) return followState(viewerId, userId)
  const target = state.users.get(userId)
  const status = target?.privacy.privateAccount ? 'PENDING' : 'ACTIVE'
  state.follows.push({ follower: viewerId, followee: userId, status, createdAt: new Date().toISOString() })
  addNotification(userId, { type: status === 'ACTIVE' ? 'FOLLOW' : 'FOLLOW_REQUEST', actorId: viewerId })
  return status === 'ACTIVE' ? 'FOLLOWING' : 'PENDING'
}

export const unfollow = (followerId, followeeId) => {
  state.follows = state.follows.filter((f) => !(f.follower === followerId && f.followee === followeeId))
}

export const publicUser = (user) => ({
  id: user.id,
  userName: user.userName,
  lastFirstName: user.lastFirstName,
  avatar: user.avatar,
})

/** UserCard of `user` as `viewerId` sees it. */
export const userCard = (viewerId, user) => ({
  ...publicUser(user),
  bio: user.bio,
  followerCount: followers(user.id).length,
  followState: followState(viewerId, user.id),
  followsYou: followState(user.id, viewerId) === 'FOLLOWING',
})

/** What `viewerId` may open on `user`'s profile. */
export const canView = (viewerId, user) => {
  if (viewerId === user.id) return { foods: true, exercises: true, plans: true, followLists: true, body: true }
  if (isBlocked(viewerId, user.id)) return { foods: false, exercises: false, plans: false, followLists: false, body: false }
  const open = !user.privacy.privateAccount || followState(viewerId, user.id) === 'FOLLOWING'
  return {
    foods: open,
    exercises: open,
    plans: open,
    followLists: open && user.privacy.showFollowLists,
    body: open && user.privacy.showBody,
  }
}

/** ProfileResponse of `user` for `viewerId`. `content` overrides the counts of foods, exercises, plans and likes. */
export const profile = (viewerId, user, content = user.content) => {
  const view = canView(viewerId, user)
  return {
    ...publicUser(user),
    bio: user.bio,
    privateAccount: user.privacy.privateAccount,
    counts: {
      followers: followers(user.id).length,
      following: following(user.id).length,
      foods: view.foods ? content.foods : 0,
      exercises: view.exercises ? content.exercises : 0,
      plans: view.plans ? content.plans : 0,
      likesReceived: content.likesReceived,
    },
    relationship: {
      self: viewerId === user.id,
      followState: followState(viewerId, user.id),
      followsYou: followState(user.id, viewerId) === 'FOLLOWING',
      blocked: isBlocked(viewerId, user.id),
    },
    canView: view,
    body: view.body ? user.body : null,
    createdAt: user.createdAt,
  }
}

// ---------- Phase 2: content visibility ----------

/** Whether `viewerId` may see something of `ownerId` with this visibility (social-v1.yaml, phase 2). */
export const canSeeItem = (viewerId, ownerId, visibility) => {
  if (viewerId === ownerId) return true
  const owner = state.users.get(ownerId)
  if (!owner || isBlocked(ownerId, viewerId) || isBlocked(viewerId, ownerId)) return false
  if (!canView(viewerId, owner).foods) return false
  if (visibility === 'PUBLIC') return true
  if (visibility === 'FOLLOWERS') return followState(viewerId, ownerId) === 'FOLLOWING'
  return false
}

/** A mock food or exercise as the API returns it to `viewerId`. */
export const catalogResponse = (viewerId, item) => {
  const { likedBy, savedBy, ...rest } = item
  return { ...rest, likedByMe: likedBy.has(viewerId), savedByMe: savedBy.has(viewerId), updatedAt: item.createdAt }
}

const planDays = (planId) => state.content.days.get(planId) ?? []

/** A mock plan as PlanResponse for `viewerId`. */
export const planResponse = (viewerId, plan) => {
  const mine = plan.userId === viewerId
  const items = planDays(plan.id).flatMap((day) => day.items)
  const doneCount = mine ? items.filter((i) => i.done).length : 0
  const owner = state.users.get(plan.userId)
  return {
    id: plan.id, userId: plan.userId, planName: plan.planName, dayStart: plan.dayStart, dayEnd: plan.dayEnd, descPlan: plan.descPlan,
    status: plan.status, createdAt: plan.createdAt, itemCount: items.length, doneCount,
    progress: mine && items.length ? Math.round((doneCount / items.length) * 100) : 0,
    visibility: plan.visibility, owner: owner ? publicUser(owner) : { id: plan.userId, userName: 'nguoidung', lastFirstName: null, avatar: null },
    mine, copyCount: plan.copyCount, copiedFrom: plan.copiedFrom,
  }
}

export const planDaysResponse = (viewerId, plan) => planDays(plan.id).map((day) => dayResponse(day, plan.userId === viewerId))

/** Counts of what `viewerId` may see of a mock person, for the profile. */
export const contentCounts = (viewerId, userId) => {
  const { foods, exercises, plans } = state.content
  const visible = (list, owner) => list.filter((item) => owner(item) === userId && canSeeItem(viewerId, userId, item.visibility))
  const own = [...foods, ...exercises].filter((item) => item.author.id === userId)
  return {
    foods: visible(foods, (i) => i.author.id).length,
    exercises: visible(exercises, (i) => i.author.id).length,
    plans: visible(plans, (p) => p.userId).length,
    likesReceived: own.reduce((total, item) => total + item.likeCount, 0),
  }
}

// ---------- Phase 4: notifications, follow requests, blocks ----------

const listeners = new Set()

/** Called with (recipientId, NotificationPush) for every new notification; the WebSocket mock pushes it. */
export const onNotification = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const unreadCount = (userId) => state.notifications.filter((n) => n.recipient === userId && !n.read).length

export const notificationResponse = (n) => ({
  id: n.id,
  type: n.type,
  actor: publicUser(state.users.get(n.actorId)),
  target: n.target ?? null,
  read: n.read,
  createdAt: n.createdAt,
})

/** Adds a notification for `recipientId` and tells the listeners (unless `silent`, for seed data). */
export function addNotification(recipientId, { type, actorId, target = null, createdAt = new Date().toISOString(), read = false, silent = false }) {
  state.seq += 1
  const n = { id: `mock-notification-${state.seq}`, recipient: recipientId, type, actorId, target, read, createdAt }
  state.notifications.push(n)
  if (!silent) listeners.forEach((listener) => listener(recipientId, { notification: notificationResponse(n), unreadCount: unreadCount(recipientId) }))
  return n
}

export const notificationsOf = (userId) =>
  state.notifications.filter((n) => n.recipient === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))

export const pendingRequests = (userId) =>
  state.follows.filter((f) => f.followee === userId && f.status === 'PENDING').sort((a, b) => b.createdAt.localeCompare(a.createdAt))

export const acceptRequest = (userId, followerId) => {
  const request = state.follows.find((f) => f.follower === followerId && f.followee === userId && f.status === 'PENDING')
  if (!request) return false
  request.status = 'ACTIVE'
  addNotification(followerId, { type: 'FOLLOW_ACCEPTED', actorId: userId })
  return true
}

export const block = (blocker, blocked) => {
  if (!isBlocked(blocker, blocked)) state.blocks.push({ blocker, blocked, createdAt: new Date().toISOString() })
  state.follows = state.follows.filter((f) => !((f.follower === blocker && f.followee === blocked) || (f.follower === blocked && f.followee === blocker)))
}

export const unblock = (blocker, blocked) => {
  state.blocks = state.blocks.filter((b) => !(b.blocker === blocker && b.blocked === blocked))
}

export const blocksOf = (userId) =>
  state.blocks.filter((b) => b.blocker === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
