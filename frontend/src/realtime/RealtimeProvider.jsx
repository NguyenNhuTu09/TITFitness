import { useEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { keys } from '../api/queries'
import { useAuth } from '../Context/useAuth'
import { actorName, notificationText } from '../features/notifications/notificationText'
import { useToast } from '../ui'
import { connectNotifications } from './notificationSocket'
import { notificationsEnabled, RealtimeContext } from './realtimeContext'

/**
 * Keeps the WebSocket to /ws open while someone is logged in and puts each pushed notification into the cache:
 * the bell's number, the top of the notification list, and a toast. REST stays the source of truth.
 */
export const RealtimeProvider = ({ children, enabled = notificationsEnabled }) => {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [connected, setConnected] = useState(false)
  const toastRef = useRef(toast)
  useEffect(() => { toastRef.current = toast }, [toast])

  useEffect(() => {
    if (!enabled || !user?.id) return undefined
    const onPush = ({ notification, unreadCount }) => {
      queryClient.setQueryData(keys.social.unread(), unreadCount)
      queryClient.setQueryData(keys.social.notifications(), (data) => {
        if (!data || data.pages[0]?.items.some((n) => n.id === notification.id)) return data
        const [first, ...rest] = data.pages
        return { ...data, pages: [{ ...first, items: [notification, ...first.items] }, ...rest] }
      })
      if (notification.type === 'FOLLOW_REQUEST') queryClient.invalidateQueries({ queryKey: keys.social.requests() })
      if (['FOLLOW', 'FOLLOW_ACCEPTED'].includes(notification.type)) queryClient.invalidateQueries({ queryKey: ['social', 'profile'] })
      toastRef.current(`${actorName(notification)} ${notificationText(notification)}`)
    }
    return connectNotifications({ onPush, onStatus: setConnected })
  }, [enabled, user?.id, queryClient])

  const value = useMemo(() => ({ enabled, connected }), [enabled, connected])
  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>
}
