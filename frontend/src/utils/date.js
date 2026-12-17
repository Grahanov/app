export function formatDate(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

export function formatDateShort(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}

export function getPricingTier(category) {
  if (!category) return 'REGULAR'
  const now = Date.now()
  if (category.earlyBirdUntil && now < new Date(category.earlyBirdUntil).getTime()) {
    return 'EARLY_BIRD'
  }
  if (category.lateFrom && now >= new Date(category.lateFrom).getTime()) {
    return 'LATE'
  }
  return 'REGULAR'
}

export function getCurrentPrice(category) {
  if (!category) return 0
  const tier = getPricingTier(category)
  if (tier === 'EARLY_BIRD') return category.earlyBirdPrice || category.regularPrice
  if (tier === 'LATE') return category.latePrice || category.regularPrice
  return category.regularPrice
}
