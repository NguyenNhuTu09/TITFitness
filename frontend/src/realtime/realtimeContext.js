import { createContext, useContext } from 'react'
import { mockPhases } from '../mocks/phases'

/**
 * Notifications (bell, page, WebSocket) need backend phase 4. Until it is deployed they are off, unless phase 4 is
 * mocked (VITE_MOCK_SOCIAL) or VITE_REALTIME=1.
 */
export const notificationsEnabled = mockPhases.includes(4) || import.meta.env.VITE_REALTIME === '1'

export const RealtimeContext = createContext({ enabled: false, connected: false })

/** { enabled, connected }: whether notifications are on, and whether the WebSocket is up right now. */
export const useRealtime = () => useContext(RealtimeContext)
