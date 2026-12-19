/** 1.240 (Vietnamese thousands separator); '—' when there is no value. */
export const formatNumber = (value, digits = 0) =>
  value == null ? '—' : Number(value).toLocaleString('vi-VN', { maximumFractionDigits: digits })

/** +0,4 / −1,2 with a real minus sign. */
export const formatSigned = (value, digits = 1) =>
  value == null ? '—' : `${value > 0 ? '+' : value < 0 ? '−' : ''}${formatNumber(Math.abs(value), digits)}`
