import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth2';
import type { VerifyCallback } from 'passport-google-oauth2';
import { ExtractJwt, Strategy as JwtStrategy } from 'passport-jwt';
import { TranscriptionConfig } from '@guardian/transcription-service-backend-common';

import { GOOGLE_WORKSPACE_DOMAIN } from '@guardian/transcription-service-common';

export const checkAuth = passport.authenticate('jwt', { session: false });

export const initPassportAuth = (config: TranscriptionConfig) => {
	passport.use(
		new GoogleStrategy(
			{
				clientID: config.auth.clientId,
				clientSecret: config.auth.clientSecret,
				callbackURL: `${config.app.rootUrl}/api/auth/oauth-callback`,
			},
			function (
				_accessToken: string,
				_refreshToken: string,
				profile: {
					_json?: { hd?: string; email?: string; email_verified?: boolean };
				},
				done: VerifyCallback,
			) {
				const claims = profile._json;
				if (
					claims?.hd === GOOGLE_WORKSPACE_DOMAIN &&
					claims.email_verified === true &&
					typeof claims.email === 'string' &&
					claims.email.length > 0
				) {
					done(null, { email: claims.email });
				} else {
					done(null, false);
				}
			},
		),
	);

	passport.use(
		new JwtStrategy(
			{
				secretOrKey: config.app.secret,
				audience: GOOGLE_WORKSPACE_DOMAIN,
				jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
			},
			function (jwt, done) {
				done(null, jwt);
			},
		),
	);
};
