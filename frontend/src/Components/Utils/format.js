import { Modal } from 'bootstrap'

/** Formats an ISO date (2024-01-09) or Instant as dd/mm/yyyy. */
export const formatDate = (value) => {
  if (!value) return ''
  const [year, month, day] = String(value).slice(0, 10).split('-')
  return `${day}/${month}/${year}`
}

export const PLAN_STATUS_LABEL = {
  IN_PROGRESS: 'Đang thực hiện',
  COMPLETED: 'Đã hoàn thành',
}

/** The Bootstrap modal with this element id, e.g. bootstrapModal('search').hide(). */
export const bootstrapModal = (id) => {
  const element = document.getElementById(id)
  return element ? Modal.getOrCreateInstance(element) : null
}
