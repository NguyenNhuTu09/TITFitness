import { contentHandlers } from './content'
import { feedHandlers } from './feed'
import { followHandlers } from './follow'
import { notificationHandlers } from './notifications'
import { planHandlers } from './plans'
import { realtimeHandlers } from '../realtime'
import { privacyHandlers } from './privacy'
import { profileHandlers } from './profile'

/** Mock handlers per contract phase (x-phase in docs/api/social-v1.yaml). */
export const handlersByPhase = {
  1: [...privacyHandlers, ...followHandlers, ...profileHandlers],
  2: [...planHandlers, ...contentHandlers],
  3: feedHandlers,
  4: [...notificationHandlers, ...realtimeHandlers],
}

export const handlersFor = (phases) => phases.flatMap((phase) => handlersByPhase[phase] ?? [])

export const allHandlers = handlersFor([1, 2, 3, 4])
