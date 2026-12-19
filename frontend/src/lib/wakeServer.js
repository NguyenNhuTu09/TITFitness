import { API_URL } from '../api/client'

/** The demo backend sleeps when idle (free hosting); waking it here hides some of the delay before sign-in. */
export const COLD_START_HINT = 'Máy chủ demo đang khởi động sau thời gian nghỉ, lần đầu có thể mất khoảng một phút.'

let woken = false
export const wakeServer = () => {
  if (woken) return
  woken = true
  fetch(`${API_URL}/actuator/health`, { mode: 'no-cors', cache: 'no-store' }).catch(() => {})
}
