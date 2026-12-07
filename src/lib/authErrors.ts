export interface AuthErrorContext {
  projectId?: string;
  hostname?: string;
}

export function extractFirebaseAuthCode(error: unknown): string {
  if (!error) return '';
  const directCode = (error as { code?: unknown })?.code;
  if (typeof directCode === 'string' && directCode.trim()) {
    return directCode.trim();
  }
  const message = error instanceof Error ? error.message : String(error);
  const match = message.match(/\b(auth\/[a-z0-9-]+)\b/i);
  return match ? match[1].toLowerCase() : '';
}

export function formatFirebaseAuthError(
  error: unknown,
  context?: AuthErrorContext
): string {
  const code = extractFirebaseAuthCode(error);
  const rawMessage = error instanceof Error ? error.message : String(error || '');
  const hostname =
    context?.hostname ??
    (typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : '');
  const projectId = context?.projectId || 'coral-emblem-wg33w';

  switch (code) {
    case 'auth/unauthorized-domain':
      return hostname
        ? `Domain "${hostname}" is not authorized for Firebase Authentication (project ${projectId}). Add "${hostname}" under Firebase Console -> Authentication -> Settings -> Authorized domains.`
        : `This application domain is not authorized for Firebase Authentication (project ${projectId}). Add it under Firebase Console -> Authentication -> Settings -> Authorized domains.`;

    case 'auth/operation-not-allowed':
      return `This sign-in provider is currently disabled in Firebase Authentication (project ${projectId}). Enable Email/Password under Firebase Console -> Authentication -> Sign-in method.`;

    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Verify your credentials and try again, or use the Recovery tab to reset your password.';

    case 'auth/email-already-in-use':
      return 'An account with this email address already exists. Use the Sign In tab to log in with your password or Google.';

    case 'auth/weak-password':
      return 'Password is too weak. Please use a password with at least 6 characters.';

    case 'auth/invalid-email':
      return 'Please enter a valid email address.';

    case 'auth/too-many-requests':
      return 'Too many unsuccessful sign-in attempts. Please wait a few minutes before trying again or reset your password.';

    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact your institution administrator.';

    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase Authentication. Please check your connection and try again.';

    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing sign-in. Try again or use "Sign in with Redirect".';

    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Use "Sign in with Redirect" below or allow popups for this site.';

    case 'auth/account-exists-with-different-credential':
      return 'An account already exists for this email using a different sign-in provider. Sign in with your original method.';

    case 'auth/missing-password':
      return 'Please enter your password.';

    default:
      if (rawMessage.toLowerCase().includes('permission') || rawMessage.toLowerCase().includes('insufficient')) {
        return 'Missing or insufficient permissions while loading your profile. Please verify your account authorization or try signing in again.';
      }
      return rawMessage || 'Authentication could not be completed. Please try again.';
  }
}
