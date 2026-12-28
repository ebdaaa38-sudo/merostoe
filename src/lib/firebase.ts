import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'settings', 'store'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function registerWithEmail(
  name: string,
  email: string,
  password: string
): Promise<User> {
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (name.trim()) {
    await updateProfile(result.user, { displayName: name.trim().slice(0, 80) });
  }
  try {
    await sendEmailVerification(result.user);
  } catch {
    // non-fatal if email delivery is throttled
  }
  return result.user;
}

export async function resendEmailVerificationLink(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function resetUserPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}

export function getAuthErrorInfo(error: unknown): {
  message: string;
  silent?: boolean;
  needsSetup?: boolean;
} {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return { message: 'تم إغلاق نافذة تسجيل الدخول قبل الإكمال.', silent: true };
    case 'auth/popup-blocked':
      return {
        message: 'المتصفح حظر نافذة تسجيل الدخول — اسمحِي بالنوافذ المنبثقة وحاولي مرة أخرى.',
        silent: true,
      };
    case 'auth/account-exists-with-different-credential':
      return { message: 'يوجد حساب مسجل بنفس البريد الإلكتروني بطريقة دخول مختلفة.' };
    case 'auth/operation-not-allowed':
      return {
        message:
          'الدخول بالبريد الإلكتروني غير مفعّل بعد في Firebase Authentication. فعّل خيار Email/Password من لوحة Firebase Console لتبدأ الخدمة فوراً.',
        needsSetup: true,
      };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return { message: 'بيانات الدخول غير صحيحة. تأكدي من البريد الإلكتروني وكلمة المرور.' };
    case 'auth/email-already-in-use':
      return { message: 'هذا البريد الإلكتروني مسجل بالفعل، جرّبي تسجيل الدخول بدلاً من إنشاء حساب جديد.' };
    case 'auth/weak-password':
      return { message: 'كلمة المرور ضعيفة — استخدمي 6 أحرف على الأقل.' };
    case 'auth/invalid-email':
      return { message: 'صيغة البريد الإلكتروني غير صحيحة.' };
    case 'auth/too-many-requests':
      return { message: 'تمت محاولات كثيرة متتالية، انتظري قليلاً ثم أعيدي المحاولة.' };
    case 'auth/network-request-failed':
      return { message: 'تحققي من الاتصال بالإنترنت وحاولي مرة أخرى.' };
    case 'auth/unauthorized-domain':
      return {
        message: 'نطاق الموقع غير مضاف في Authorized domains داخل Firebase Authentication.',
        needsSetup: true,
      };
    default:
      return { message: 'لم يكتمل تسجيل الدخول، يرجى المحاولة مرة أخرى.' };
  }
}
