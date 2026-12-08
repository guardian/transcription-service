import { AuthState, LoggedInUser } from '@/types';
import { GOOGLE_WORKSPACE_DOMAIN } from '@guardian/transcription-service-common';
import { BrowserHistory } from 'history';
import { jwtDecode } from 'jwt-decode';

export const initialState: AuthState = {
	token: undefined,
	loggedInUser: undefined,
};

function isLoginInvalid(token: string): boolean {
	const loggedInUser = jwtDecode<LoggedInUser & { aud?: string }>(token);
	// JWT expiry is epoch seconds, Date.now() is epoch millis
	console.log(`token will be expired at ${new Date(loggedInUser.exp * 1000)}`);
	return (
		loggedInUser.aud !== GOOGLE_WORKSPACE_DOMAIN ||
		loggedInUser.exp * 1000 < Date.now()
	);
}

export const initAuth = (browserHistory: BrowserHistory): AuthState => {
	const urlParams = new URLSearchParams(window.location.search);
	const maybeParameterToken = urlParams.get('auth');

	if (maybeParameterToken) {
		localStorage.setItem('transcription-auth', maybeParameterToken);
		urlParams.delete('auth');
		browserHistory.replace({
			search: `?${urlParams.toString()}`,
		});
	}

	const maybeToken =
		maybeParameterToken ?? localStorage.getItem('transcription-auth');

	if (maybeToken) {
		if (isLoginInvalid(maybeToken)) {
			localStorage.removeItem('transcription-auth');
			return initialState;
		} else {
			return {
				loggedInUser: jwtDecode(maybeToken) as LoggedInUser,
				token: maybeToken,
			};
		}
	} else {
		return initialState;
	}
};

export function logOutIfLoginExpired(token: string | undefined) {
	if (token && isLoginInvalid(token)) {
		logOut();
	}
}

export function logOut() {
	localStorage.removeItem('transcription-auth');
	window.location.href = '/';
}
