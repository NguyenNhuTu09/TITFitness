import { Client, ReconnectionTimeMode } from '@stomp/stompjs'
import { refreshAccessToken } from '../api/client'
import { tokenStorage } from '../api/tokenStorage'
import { WS_URL } from './wsUrl'

/** Seconds left on a JWT, or 0 if it can't be read. */
const secondsLeft = (token) => {
  try {
    const { exp } = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return exp ? exp - Date.now() / 1000 : Infinity
  } catch {
    return 0
  }
}

/**
 * Connects to /ws with STOMP and calls `onPush(NotificationPush)` for every message on /user/queue/notifications.
 * The access token goes in the CONNECT frame; it is refreshed first when (nearly) expired, and after the server
 * refuses it (ERROR frame). Reconnects with backoff 1 s, 2 s, 4 s … up to 30 s. `onStatus(connected)` tells the
 * caller when to stop or start polling. Returns a function that disconnects.
 */
export const connectNotifications = ({ onPush, onStatus }) => {
  let refreshNext = false
  const client = new Client({
    brokerURL: WS_URL,
    heartbeatIncoming: 10_000,
    heartbeatOutgoing: 10_000,
    reconnectDelay: 1000,
    reconnectTimeMode: ReconnectionTimeMode.EXPONENTIAL,
    maxReconnectDelay: 30_000,
    debug: () => {},
    beforeConnect: async () => {
      let token = tokenStorage.getAccessToken()
      if (refreshNext || !token || secondsLeft(token) < 30) {
        refreshNext = false
        token = await refreshAccessToken().catch(() => tokenStorage.getAccessToken())
      }
      client.connectHeaders = { Authorization: `Bearer ${token}` }
    },
    onConnect: () => {
      onStatus(true)
      client.subscribe('/user/queue/notifications', (message) => {
        try {
          onPush(JSON.parse(message.body))
        } catch {
          // A message that is not JSON is ignored; REST stays the source of truth.
        }
      })
    },
    onStompError: () => { refreshNext = true },
    onWebSocketClose: () => onStatus(false),
  })
  client.activate()
  return () => {
    onStatus(false)
    client.deactivate()
  }
}
