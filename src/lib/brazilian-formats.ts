export function digitsOnly(value: string) {
  return value.replace(/\D/g, '')
}

export function normalizePhone(value: string) {
  const digits = digitsOnly(value)
  return digits.length === 13 && digits.startsWith('55')
    ? digits.slice(2)
    : digits
}

export function formatCellphone(value: string) {
  const digits = normalizePhone(value)
  if (!digits) return ''
  if (digits.length <= 2) return '(' + digits
  const area = digits.slice(0, 2)
  const number = digits.slice(2)
  const prefix = number.slice(0, 5)
  const suffix = number.slice(5)
  return '(' + area + ') ' + prefix + (suffix ? '-' + suffix : '')
}

export function formatCep(value: string) {
  const digits = digitsOnly(value)
  const suffix = digits.slice(5)
  return digits.slice(0, 5) + (suffix ? '-' + suffix : '')
}
