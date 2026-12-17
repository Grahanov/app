export function formatIDR(amount) {
  const num = Number(amount)
  if (isNaN(num)) return 'Rp 0'
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(num)
}

export function formatIDRShort(amount) {
  if (amount >= 1000000) {
    const millions = amount / 1000000
    const formatted = millions % 1 === 0 ? millions.toString() : millions.toFixed(1)
    return `Rp ${formatted}Jt`
  }
  return formatIDR(amount)
}
