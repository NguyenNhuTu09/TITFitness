/** "Chào buổi sáng" … by the hour. */
export const greeting = (hour = new Date().getHours()) =>
  hour < 11 ? 'Chào buổi sáng' : hour < 14 ? 'Chào buổi trưa' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'

/** The given name: the last word of a Vietnamese full name ("Nguyễn Minh Anh" → "Anh"), else the user name. */
export const firstName = (user) => {
  const full = user?.lastFirstName?.trim()
  return full ? full.split(/\s+/).slice(-2).join(' ') : user?.userName ?? ''
}

/** "Thứ 7, 19 tháng 12" */
export const longDate = (date = new Date()) => {
  const text = date.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' })
  return text.charAt(0).toUpperCase() + text.slice(1)
}
