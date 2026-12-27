import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { refreshSession, refreshTokenStorage } from '@/api/session';
import { PageLoader } from '@/components/ui/Feedback';
import { useStartSession } from '@/hooks/useSession';

/** Google login ends here. The token is in the part after "#", which browsers never send to a server. */
export const OAuthCallbackPage = () => {
  const navigate = useNavigate();
  const startSession = useStartSession();
  useEffect(() => {
    const refreshToken = new URLSearchParams(window.location.hash.slice(1)).get('refreshToken');
    // Removes the token from the address bar and the browser history.
    window.history.replaceState(null, '', window.location.pathname);
    if (refreshToken) refreshTokenStorage.save(refreshToken);
    void refreshSession().then((session) => {
      if (session) startSession(session);
      navigate(session ? '/dashboard' : '/login?error=google', { replace: true });
    });
  }, [navigate, startSession]);
  return <PageLoader label="Finishing your login" />;
};
