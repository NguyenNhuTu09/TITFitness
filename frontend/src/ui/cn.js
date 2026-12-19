/** Joins class names, skipping false, null and undefined: cn('a', isOn && 'b'). */
export const cn = (...classes) => classes.filter(Boolean).join(' ')
