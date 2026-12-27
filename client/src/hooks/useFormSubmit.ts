import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { type DefaultValues, type FieldValues, type Path, type Resolver, useForm } from 'react-hook-form';
import type { z } from 'zod';
import { getErrorMessage, getFieldErrors } from '@/lib/apiError';

interface FormSettings<TValues extends FieldValues> {
  schema: z.ZodType<TValues, FieldValues>;
  defaultValues: DefaultValues<TValues>;
  onSubmit: (values: TValues) => Promise<unknown>;
}

/** React Hook Form with Zod checks, plus one place that shows the server's answer to a refused form. */
export const useFormSubmit = <TValues extends FieldValues>({ schema, defaultValues, onSubmit }: FormSettings<TValues>) => {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const resolver = zodResolver(schema as never) as unknown as Resolver<TValues>;
  const form = useForm<TValues>({ resolver, defaultValues });

  const showServerErrors = (error: unknown): void => {
    const knownErrors = getFieldErrors(error).filter(({ field }) => field in form.getValues());
    knownErrors.forEach(({ field, message }) => form.setError(field as Path<TValues>, { message }));
    if (knownErrors.length === 0) setSubmitError(getErrorMessage(error));
  };

  const submit = form.handleSubmit(async (values) => {
    setSubmitError(null);
    await onSubmit(values).catch(showServerErrors);
  });

  /** Everything a field needs: its registration and its error text. */
  const field = (name: Path<TValues>) => {
    const { error } = form.getFieldState(name, form.formState);
    return { ...form.register(name), error: error?.message };
  };

  return { form, field, submit, submitError, isBusy: form.formState.isSubmitting };
};
