import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { ExtractJwt, Strategy as JwtStrategy } from 'passport-jwt';
import type { AccessTokenPayload } from '../modules/auth/accessToken';
import { findOrCreateGoogleUser } from '../modules/auth/googleLogin.service';
import { readRoleFromState } from '../modules/auth/oauthState';
import { loadPrincipal } from '../modules/auth/principalLoader';
import { env, isGoogleLoginEnabled } from './env';

const jwtStrategy = new JwtStrategy(
  {
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: env.JWT_ACCESS_SECRET,
    algorithms: ['HS256'],
  },
  (payload: AccessTokenPayload, done) => {
    loadPrincipal(payload).then((principal) => done(null, principal ?? false), done);
  },
);

const createGoogleStrategy = () =>
  new GoogleStrategy(
    {
      clientID: env.GOOGLE_CLIENT_ID as string,
      clientSecret: env.GOOGLE_CLIENT_SECRET as string,
      callbackURL: env.GOOGLE_CALLBACK_URL,
      passReqToCallback: true,
    },
    (request, _accessToken, _refreshToken, profile, done) => {
      findOrCreateGoogleUser(profile, readRoleFromState(request)).then((user) => done(null, user), done);
    },
  );

export const configurePassport = (): void => {
  passport.use(jwtStrategy);
  if (isGoogleLoginEnabled) passport.use(createGoogleStrategy());
};
