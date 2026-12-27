import { useGetLoginOptionsQuery } from '@/api/authApi';
import { buttonStyles } from '@/components/ui/Button';

/** Only shown when the server has Google keys. The role is used when the account is new. */
export const GoogleButton = ({ role = 'PLANNER' }: { role?: 'PLANNER' | 'VENDOR' }) => {
  const { data } = useGetLoginOptionsQuery();
  if (!data?.isGoogleLoginEnabled) return null;
  return (
    <a href={`/api/auth/google?role=${role}`} className={buttonStyles({ variant: 'secondary', className: 'mt-4 w-full' })}>
      Continue with Google
    </a>
  );
};
