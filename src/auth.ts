import { Amplify } from 'aws-amplify';
import { cognitoUserPoolsTokenProvider } from 'aws-amplify/auth/cognito';
import { sharedInMemoryStorage } from 'aws-amplify/utils';
import { confirmResetPassword, confirmSignIn, fetchAuthSession, resetPassword, signIn, signOut } from 'aws-amplify/auth';
import { config } from './config';

Amplify.configure({ Auth: { Cognito: { userPoolId: config.userPoolId, userPoolClientId: config.userPoolClientId } } });
cognitoUserPoolsTokenProvider.setKeyValueStorage(sharedInMemoryStorage);

export type LoginStep = 'signed-in' | 'new-password' | 'code';

function loginStep(result: Awaited<ReturnType<typeof signIn>>): LoginStep {
  if (result.isSignedIn) return 'signed-in';
  const step = result.nextStep.signInStep;
  if (step === 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED') return 'new-password';
  if (['CONFIRM_SIGN_IN_WITH_TOTP_CODE', 'CONFIRM_SIGN_IN_WITH_SMS_CODE', 'CONFIRM_SIGN_IN_WITH_EMAIL_CODE'].includes(step)) return 'code';
  if (step === 'RESET_PASSWORD') throw new Error('Please use Forgot password to reset your password.');
  throw new Error('This account requires an authentication step not supported here. Contact your administrator.');
}

export const auth = {
  async signIn(email: string, password: string): Promise<LoginStep> {
    return loginStep(await signIn({ username: email.trim(), password, options: { authFlowType: 'USER_SRP_AUTH' } }));
  },
  async confirm(value: string): Promise<LoginStep> {
    return loginStep(await confirmSignIn({ challengeResponse: value }));
  },
  async token(): Promise<string> {
    const token = (await fetchAuthSession()).tokens?.accessToken.toString();
    if (!token) throw new Error('Your session has expired. Please sign in again.');
    return token;
  },
  signOut: () => signOut(),
  reset: (email: string) => resetPassword({ username: email.trim() }),
  finishReset: (email: string, code: string, password: string) => confirmResetPassword({ username: email.trim(), confirmationCode: code.trim(), newPassword: password }),
};