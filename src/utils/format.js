export const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(Number(value || 0))

export const date = (value) => value
  ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(value))
  : '—'

export const imageUrl = (product) => product?.image_url || product?.image_urls?.[0] || ''

export const friendlyError = (error) => error?.message || 'Something went wrong. Please try again.'
