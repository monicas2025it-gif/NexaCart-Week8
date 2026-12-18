export function isEmailRateLimitError(error) {
  const message = typeof error?.message === 'string' ? error.message : ''
  return /email.*rate.?limit|rate.?limit.*email|over_email_send_rate_limit/i.test(message)
}

export function isEmailDeliveryError(error) {
  const message = typeof error?.message === 'string' ? error.message : ''
  return isEmailRateLimitError(error)
    || /error sending (?:the )?(?:confirmation|verification) email|failed to send (?:the )?(?:confirmation|verification) email/i.test(message)
}

export function getAuthErrorMessage(error, fallback) {
  const message = typeof error?.message === 'string' ? error.message : ''
  if (isEmailRateLimitError(error)) {
    return 'Supabase has temporarily limited email sending. Wait before requesting another email, and check your inbox and spam folder for an earlier message.'
  }
  if (isEmailDeliveryError(error)) {
    return 'Supabase could not send the verification email. Check the Resend SMTP settings in Supabase. The account may already exist, so check Authentication → Users before trying to register again.'
  }
  return message || fallback
}
