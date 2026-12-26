import { Amplify } from 'aws-amplify';
import { cognitoUserPoolsTokenProvider } from 'aws-amplify/auth/cognito';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { confirmResetPassword, confirmSignIn, fetchAuthSession, resetPassword, signIn, signOut } from 'aws-amplify/auth';
import { config } from './config';
import { isAdminSessionExpired } from './session';

Amplify.configure({ Auth: { Cognito: { userPoolId: config.userPoolId, userPoolClientId: config.userPoolClientId } } });
cognitoUserPoolsTokenProvider.setKeyValueStorage(AsyncStorage);
const sessionTimestampKey = '@field-and-herd/admin-signed-in-at';
const expiredSessionMessage = 'Your admin session expired. Please sign in again.';

async function saveSignedInAt(): Promise<void> {
  await AsyncStorage.setItem(sessionTimestampKey, String(Date.now()));
}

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
    const step = loginStep(await signIn({ username: email.trim(), password, options: { authFlowType: 'USER_SRP_AUTH' } }));
    if (step === 'signed-in') await saveSignedInAt();
    return step;
  },
  async confirm(value: string): Promise<LoginStep> {
    const step = loginStep(await confirmSignIn({ challengeResponse: value }));
    if (step === 'signed-in') await saveSignedInAt();
    return step;
  },
  async token(): Promise<string> {
    const signedInAt = await AsyncStorage.getItem(sessionTimestampKey);
    if (isAdminSessionExpired(signedInAt)) {
      await this.signOut();
      throw new Error(expiredSessionMessage);
    }
    const token = (await fetchAuthSession()).tokens?.accessToken.toString();
    if (!token) {
      await this.signOut();
      throw new Error('Your session has expired. Please sign in again.');
    }
    return token;
  },
  async signOut(): Promise<void> {
    try { await signOut(); }
    finally { await AsyncStorage.removeItem(sessionTimestampKey); }
  },
  reset: (email: string) => resetPassword({ username: email.trim() }),
  finishReset: (email: string, code: string, password: string) => confirmResetPassword({ username: email.trim(), confirmationCode: code.trim(), newPassword: password }),
};