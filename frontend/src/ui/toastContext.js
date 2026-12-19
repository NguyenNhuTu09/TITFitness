import { createContext, useContext } from 'react'

export const ToastContext = createContext(() => {})

/** toast('Đã thêm vào kế hoạch') or toast('Không xoá được', { tone: 'danger' }) */
export const useToast = () => useContext(ToastContext)
