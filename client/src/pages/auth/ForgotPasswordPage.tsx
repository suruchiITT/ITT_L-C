import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useRequestResetCodeMutation, useResetPasswordMutation } from '@/api/authApi';
import { AuthLayout } from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/Button';
import { ErrorNote } from '@/components/ui/Feedback';
import { TextField } from '@/components/ui/Fields';
import { useToast } from '@/hooks/useAction';
import { useFormSubmit } from '@/hooks/useFormSubmit';
import { emailText, newPassword, passwordHint } from '@/lib/schemas';

const EmailStep = ({ onSent }: { onSent: (email: string) => void }) => {
  const [requestResetCode] = useRequestResetCodeMutation();
  const { field, submit, submitError, isBusy } = useFormSubmit({
    schema: z.object({ email: emailText }),
    defaultValues: { email: '' },
    onSubmit: async ({ email }) => {
      await requestResetCode({ email }).unwrap();
      onSent(email);
    },
  });
  return (
    <form className="space-y-4" noValidate onSubmit={submit}>
      {submitError && <ErrorNote>{submitError}</ErrorNote>}
      <TextField label="Email" type="email" autoComplete="email" {...field('email')} />
      <Button type="submit" className="w-full" isBusy={isBusy}>
        Send code
      </Button>
    </form>
  );
};

const resetSchema = z.object({ otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code'), newPassword });

const CodeStep = ({ email }: { email: string }) => {
  const [resetPassword] = useResetPasswordMutation();
  const navigate = useNavigate();
  const showToast = useToast();
  const { field, submit, submitError, isBusy } = useFormSubmit({
    schema: resetSchema,
    defaultValues: { otp: '', newPassword: '' },
    onSubmit: async (values) => {
      await resetPassword({ email, ...values }).unwrap();
      showToast('Password changed. You can log in now.');
      navigate('/login');
    },
  });
  return (
    <form className="space-y-4" noValidate onSubmit={submit}>
      {submitError && <ErrorNote>{submitError}</ErrorNote>}
      <TextField label="6-digit code" inputMode="numeric" autoComplete="one-time-code" {...field('otp')} />
      <TextField label="New password" type="password" autoComplete="new-password" hint={passwordHint} {...field('newPassword')} />
      <Button type="submit" className="w-full" isBusy={isBusy}>
        Change password
      </Button>
    </form>
  );
};

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState<string | null>(null);
  const description = email
    ? `If ${email} has an account, a code is on its way. It works for a few minutes.`
    : 'We will email you a code to set a new one.';
  return (
    <AuthLayout title="Reset your password" description={description}>
      {email ? <CodeStep email={email} /> : <EmailStep onSent={setEmail} />}
      <Link to="/login" className="mt-6 block text-center font-semibold text-rani-700 hover:underline">
        Back to login
      </Link>
    </AuthLayout>
  );
};
