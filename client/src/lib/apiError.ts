interface ErrorDetail {
  field?: string;
  code?: string;
  message: string;
}

interface ErrorBody {
  error?: { code?: string; message?: string; details?: ErrorDetail[] };
}

const readBody = (error: unknown): ErrorBody['error'] =>
  typeof error === 'object' && error !== null && 'data' in error ? (error.data as ErrorBody | undefined)?.error : undefined;

export const getErrorCode = (error: unknown): string | undefined => readBody(error)?.code;

export const getFieldErrors = (error: unknown): { field: string; message: string }[] =>
  (readBody(error)?.details ?? []).flatMap(({ field, message }) => (field ? [{ field, message }] : []));

/** One readable sentence for any failed request. */
export const getErrorMessage = (error: unknown): string => {
  const body = readBody(error);
  const ruleMessages = body?.details?.filter(({ code }) => code).map(({ message }) => message) ?? [];
  if (ruleMessages.length > 0) return ruleMessages.join(' ');
  if (body?.message) return body.message;
  const isOffline = typeof error === 'object' && error !== null && 'status' in error && error.status === 'FETCH_ERROR';
  return isOffline ? 'The server cannot be reached. Check your connection and try again.' : 'Something went wrong. Please try again.';
};
