import { Link } from 'react-router-dom';
import { z } from 'zod';
import { useLoginMutation, useRegisterMutation } from '@/api/authApi';
import { AuthLayout } from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/Button';
import { ErrorNote } from '@/components/ui/Feedback';
import { TextField } from '@/components/ui/Fields';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { useStartSession } from '@/hooks/useSession';
import { emailText, newPassword, passwordHint, requiredText } from '@/lib/schemas';
import { GoogleButton } from './GoogleButton';

const registerSchema = z.object({
  name: requiredText('Enter your name', 100),
  email: emailText,
  password: newPassword,
  role: z.enum(['PLANNER', 'VENDOR']),
});

const roleChoices = [
  { value: 'PLANNER', title: 'I am planning an event', hint: 'Budget, guests, tasks and vendors' },
  { value: 'VENDOR', title: 'I offer services', hint: 'Receive and manage bookings' },
] as const;

export const RegisterPage = () => {
  const [register] = useRegisterMutation();
  const [login] = useLoginMutation();
  const startSession = useStartSession();
  const { form, field, submit, submitError, isBusy } = useFormSubmit<z.infer<typeof registerSchema>>({
    schema: registerSchema,
    defaultValues: { name: '', email: '', password: '', role: 'PLANNER' },
    onSubmit: async (values) => {
      await register(values).unwrap();
      startSession(await login({ email: values.email, password: values.password }).unwrap());
    },
  });
  return (
    <AuthLayout title="Create your account" description="It takes less than a minute.">
      <form className="space-y-4" noValidate onSubmit={submit}>
        {submitError && <ErrorNote>{submitError}</ErrorNote>}
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-1 text-sm font-semibold">What brings you here?</legend>
          {roleChoices.map(({ value, title, hint }) => (
            <label key={value} className="cursor-pointer rounded-lg border border-line bg-panel p-3 has-checked:border-rani-600 has-checked:bg-rani-50 has-focus-visible:outline-2 has-focus-visible:outline-rani-600">
              <input type="radio" value={value} className="sr-only" {...form.register('role')} />
              <span className="block font-semibold">{title}</span>
              <span className="text-sm text-muted">{hint}</span>
            </label>
          ))}
        </fieldset>
        <TextField label="Full name" autoComplete="name" {...field('name')} />
        <TextField label="Email" type="email" autoComplete="email" {...field('email')} />
        <TextField label="Password" type="password" autoComplete="new-password" hint={passwordHint} {...field('password')} />
        <Button type="submit" className="w-full" isBusy={isBusy}>
          Create account
        </Button>
      </form>
      <GoogleButton role={form.watch('role')} />
      <p className="mt-6 text-center text-muted">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-rani-700 hover:underline">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
};
