const fallback = {
  401: 'Your session is no longer valid. Sign in again.',
  409: 'This request conflicts with existing records.',
  422: 'Review the submitted values and try again.',
  503: 'The service is temporarily unavailable. Try again shortly.',
}

export function normalizeApiError(error) {
  const status = error.response?.status
  const detail = error.response?.data?.detail
  const issues = Array.isArray(detail) ? detail : detail?.errors
  const message = typeof detail === 'string'
    ? detail
    : fallback[status] || (status ? 'The request failed.' : 'Could not reach the API. Check your connection and try again.')

  return Object.assign(new Error(message, { cause: error }), {
    status,
    issues: Array.isArray(issues) ? issues.map(({ loc, field, row, msg, message }) => ({
      field: field ?? loc?.slice(1).join('.'),
      row,
      message: msg ?? message,
    })) : [],
  })
}
