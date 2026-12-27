import { useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLogoutMutation } from '@/api/authApi';
import { baseApi } from '@/api/baseApi';
import { refreshSession, refreshTokenStorage, type Session } from '@/api/session';
import { sessionEnded, sessionStarted } from '@/app/authSlice';
import { useAppDispatch } from '@/app/store';

/** On page load, continues the last session if its refresh token still works. */
export const useRestoredSession = (): void => {
  const dispatch = useAppDispatch();
  useEffect(() => {
    void refreshSession().then((session) => dispatch(session ? sessionStarted(session) : sessionEnded()));
  }, [dispatch]);
};

export const useStartSession = () => {
  const dispatch = useAppDispatch();
  return useCallback(
    (session: Session) => {
      refreshTokenStorage.save(session.refreshToken);
      dispatch(baseApi.util.resetApiState());
      dispatch(sessionStarted(session));
    },
    [dispatch],
  );
};

export const useLogOut = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [logout] = useLogoutMutation();
  return async (): Promise<void> => {
    const refreshToken = refreshTokenStorage.read();
    if (refreshToken) await logout({ refreshToken });
    refreshTokenStorage.clear();
    dispatch(sessionEnded());
    // Cached answers belong to the old user, so the next user must not see them.
    dispatch(baseApi.util.resetApiState());
    navigate('/login');
  };
};
