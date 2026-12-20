import { setupWorker } from 'msw/browser'
import { handlersFor } from './handlers'

/**
 * Starts the service worker that answers the social endpoints of the given phases. Everything else (login, foods,
 * plans) still goes to the real backend.
 */
export const startMocks = async (phases) => {
  const worker = setupWorker(...handlersFor(phases))
  await worker.start({ onUnhandledRequest: 'bypass', quiet: true })
  console.info(`[mock] API mạng xã hội giả lập cho giai đoạn ${phases.join(', ')} (VITE_MOCK_SOCIAL)`)
  return worker
}
