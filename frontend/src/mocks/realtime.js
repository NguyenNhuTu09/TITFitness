import { ws } from 'msw'
import { WS_URL } from '../realtime/wsUrl'
import { acceptRequest, addNotification, db, follow, followState, isMockUser, onNotification } from './db'

/**
 * The realtime channel of social-v1.yaml (x-websocket): STOMP 1.2 over a plain WebSocket at /ws, JWT in the
 * CONNECT frame, pushes on /user/queue/notifications. This mock speaks just enough STOMP for @stomp/stompjs, and
 * makes the mock people react, so the bell can be tried: they follow back (or ask to, for a private account),
 * accept your request to a private account, and now and then like something.
 */
const IS_TEST = import.meta.env.MODE === 'test'

const frame = (command, headers = {}, body = '') =>
  `${command}\n${Object.entries(headers).map(([k, v]) => `${k}:${v}`).join('\n')}\n\n${body}\0`

const parseFrames = (data) => String(data).split('\0').map((raw) => raw.replace(/^\n+/, '')).filter(Boolean).map((raw) => {
  const [head, ...rest] = raw.split('\n\n')
  const [command, ...lines] = head.split('\n')
  const headers = Object.fromEntries(lines.map((line) => [line.slice(0, line.indexOf(':')), line.slice(line.indexOf(':') + 1)]))
  return { command, headers, body: rest.join('\n\n') }
})

const subjectOf = (authorization) => {
  try {
    const token = authorization.replace(/^Bearer\s+/i, '')
    return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub ?? null
  } catch {
    return null
  }
}

const later = (ms, fn) => { if (!IS_TEST) setTimeout(fn, ms) }

/** What a mock person does a few seconds after you follow them. */
export const simulateAfterFollow = (viewerId, userId, state) => {
  if (!isMockUser(userId)) return
  if (state === 'PENDING') {
    later(5000, () => acceptRequest(userId, viewerId))
    return
  }
  later(4000, () => {
    if (followState(userId, viewerId) === 'NONE') follow(userId, viewerId) // notifies: FOLLOW, or FOLLOW_REQUEST if you are private
  })
}

const chat = ws.link(WS_URL)

export const realtimeHandlers = [
  chat.addEventListener('connection', ({ client }) => {
    let userId = null
    let subscription = null
    let messageId = 0
    const unsubscribe = onNotification((recipient, push) => {
      if (recipient !== userId || !subscription) return
      messageId += 1
      client.send(frame('MESSAGE', {
        destination: '/user/queue/notifications', subscription, 'message-id': messageId, 'content-type': 'application/json',
      }, JSON.stringify(push)))
    })
    // Every 45 s someone likes one of the mock foods "you" posted, so pushes keep coming.
    const likes = IS_TEST ? null : setInterval(() => {
      if (!userId || !subscription) return
      const food = db.content.foods[Math.floor(Math.random() * db.content.foods.length)]
      const actor = `mock-user-${1 + Math.floor(Math.random() * 11)}`
      addNotification(userId, { type: 'LIKE_FOOD', actorId: actor, target: { type: 'FOOD', id: food.id, title: food.nameFood, image: null } })
    }, 45_000)

    client.addEventListener('message', (event) => {
      parseFrames(event.data).forEach(({ command, headers }) => {
        if (command === 'CONNECT' || command === 'STOMP') {
          userId = subjectOf(headers.Authorization ?? headers.authorization ?? '')
          if (!userId) {
            client.send(frame('ERROR', { message: 'Unauthorized' }, 'Invalid or expired token'))
            client.close()
            return
          }
          client.send(frame('CONNECTED', { version: '1.2', 'heart-beat': '0,0' }))
        } else if (command === 'SUBSCRIBE' && headers.destination === '/user/queue/notifications') {
          subscription = headers.id
        } else if (command === 'UNSUBSCRIBE') {
          subscription = null
        } else if (command === 'DISCONNECT') {
          if (headers.receipt) client.send(frame('RECEIPT', { 'receipt-id': headers.receipt }))
          client.close()
        }
      })
    })
    client.addEventListener('close', () => {
      unsubscribe()
      if (likes) clearInterval(likes)
    })
  }),
]
