import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { useLoginMutation } from '@/api/authApi';
import { AuthLayout } from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/Button';
import { ErrorNote } from '@/components/ui/Feedback';
import { TextField } from '@/components/ui/Fields';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { useStartSession } from '@/hooks/useSession';
import { emailText } from '@/lib/schemas';
import { GoogleButton } from './GoogleButton';

const loginSchema = z.object({ email: emailText, password: z.string().min(1, 'Enter your password') });

export const LoginPage = () => {
  const [login] = useLoginMutation();
  const startSession = useStartSession();
  const [searchParams] = useSearchParams();
  const { field, submit, submitError, isBusy } = useFormSubmit({
    schema: loginSchema,
    defaultValues: { email: '', password: '' },
    onSubmit: async (values) => startSession(await login(values).unwrap()),
  });
  const errorText = submitError ?? (searchParams.get('error') === 'google' ? 'Google login did not work. Please try again.' : null);
  return (
    <AuthLayout title="Welcome back" description="Log in to continue planning.">
      <form className="space-y-4" noValidate onSubmit={submit}>
        {errorText && <ErrorNote>{errorText}</ErrorNote>}
        <TextField label="Email" type="email" autoComplete="email" {...field('email')} />
        <TextField label="Password" type="password" autoComplete="current-password" {...field('password')} />
        <Button type="submit" className="w-full" isBusy={isBusy}>
          Log in
        </Button>
        <Link to="/forgot-password" className="block text-center font-semibold text-rani-700 hover:underline">
          Forgot your password?
        </Link>
      </form>
      <GoogleButton />
      <p className="mt-6 text-center text-muted">
        New here?{' '}
        <Link to="/register" className="font-semibold text-rani-700 hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
};
