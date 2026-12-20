/** 1.240 (Vietnamese thousands separator); '—' when there is no value. */
export const formatNumber = (value, digits = 0) =>
  value == null ? '—' : Number(value).toLocaleString('vi-VN', { maximumFractionDigits: digits })

/** +0,4 / −1,2 with a real minus sign. */
export const formatSigned = (value, digits = 1) =>
  value == null ? '—' : `${value > 0 ? '+' : value < 0 ? '−' : ''}${formatNumber(Math.abs(value), digits)}`

const UNITS = [
  [60, 'giây'], [60, 'phút'], [24, 'giờ'], [7, 'ngày'], [4.35, 'tuần'], [12, 'tháng'], [Infinity, 'năm'],
]

/** "5 phút trước", "Vừa xong" — how long ago an ISO time was. */
export const timeAgo = (iso, now = Date.now()) => {
  let value = Math.max(0, (now - Date.parse(iso)) / 1000)
  if (value < 45) return 'Vừa xong'
  for (const [step, unit] of UNITS) {
    if (value < step) return `${Math.floor(value)} ${unit} trước`
    value /= step
  }
  return ''
}
