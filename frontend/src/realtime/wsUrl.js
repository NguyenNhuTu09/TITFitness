import { API_URL } from '../api/client'

/**
 * The STOMP endpoint (x-websocket in social-v1.yaml): /ws on the API's host. When the API is on the same host as
 * the page (VITE_API_URL empty, nginx proxies), it is the page's own host.
 */
export const WS_URL = import.meta.env.VITE_WS_URL
  ?? (API_URL
    ? `${API_URL.replace(/^http/, 'ws')}/ws`
    : `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`)
