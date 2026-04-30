'use client';

import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiRequestError } from './api-client';

export function getUserFacingErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiRequestError) {
    return error.message;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

export function applyServerFieldErrors<TFieldValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TFieldValues>,
) {
  if (!(error instanceof ApiRequestError) || !error.fieldErrors) {
    return;
  }

  for (const [field, messages] of Object.entries(error.fieldErrors)) {
    if (!messages.length) {
      continue;
    }

    setError(field as Path<TFieldValues>, {
      type: 'server',
      message: messages[0],
    });
  }
}
