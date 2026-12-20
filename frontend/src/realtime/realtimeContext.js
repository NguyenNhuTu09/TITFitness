import { createContext, useContext } from 'react'
import { mockPhases } from '../mocks/phases'

/**
 * Notifications (bell, page, WebSocket) are on, unless VITE_REALTIME=0 (e.g. a backend without /ws). Unit tests
 * turn them on per test with <RealtimeProvider enabled>, so other tests open no socket.
 */
export const notificationsEnabled = mockPhases.includes(4)
  || (import.meta.env.MODE !== 'test' && import.meta.env.VITE_REALTIME !== '0')

export const RealtimeContext = createContext({ enabled: false, connected: false })

/** { enabled, connected }: whether notifications are on, and whether the WebSocket is up right now. */
export const useRealtime = () => useContext(RealtimeContext)
