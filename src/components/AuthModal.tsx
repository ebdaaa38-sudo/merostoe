import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, User as UserIcon, X } from 'lucide-react';
import {
  getAuthErrorInfo,
  registerWithEmail,
  resetUserPassword,
  signInWithEmail,
  signInWithGoogle,
} from '../lib/firebase';
import { BrandMark } from './BrandMark';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

type AuthMode = 'login' | 'register' | 'reset';

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose, onSuccess }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  if (!open) return null;

  const clearFeedback = () => {
    setErrorMsg('');
    setInfoMsg('');
  };

  const switchMode = (nextMode: AuthMode) => {
    clearFeedback();
    setMode(nextMode);
  };

  const handleGoogleSignIn = async () => {
    clearFeedback();
    setBusy(true);
    try {
      await signInWithGoogle();
      onSuccess('تم تسجيل الدخول بحساب جوجل بنجاح.');
      onClose();
    } catch (error) {
      const info = getAuthErrorInfo(error);
      if (!info.silent && !info.needsSetup) {
        console.error('Google auth error:', error);
      }
      if (!info.silent) {
        setErrorMsg(info.message);
      } else {
        setInfoMsg(info.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();

    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('يرجى إدخال بريد إلكتروني صحيح.');
      return;
    }

    if (mode === 'reset') {
      setBusy(true);
      try {
        await resetUserPassword(cleanEmail);
        setInfoMsg('تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.');
      } catch (error) {
        setErrorMsg(getAuthErrorInfo(error).message);
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === 'register' && name.trim().length < 2) {
      setErrorMsg('يرجى كتابة الاسم الكامل.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(cleanEmail, password);
        onSuccess('تم تسجيل الدخول بنجاح.');
      } else {
        await registerWithEmail(name, cleanEmail, password);
        onSuccess('تم إنشاء حسابك! أرسلنا رابط تفعيل إلى بريدك الإلكتروني.');
      }
      setPassword('');
      onClose();
    } catch (error) {
      const info = getAuthErrorInfo(error);
      if (!info.silent && !info.needsSetup) {
        console.error('Auth error:', error);
      }
      setErrorMsg(info.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="تسجيل الدخول إلى Mero Store"
    >
      <div
        className="w-full max-w-md bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm overflow-hidden max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-white border-b border-[#E6E1D7] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BrandMark size={30} />
            <h2 className="font-display text-xl font-bold text-[#181615]">
              {mode === 'login' && 'تسجيل الدخول'}
              {mode === 'register' && 'إنشاء حساب جديد'}
              {mode === 'reset' && 'استعادة كلمة المرور'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-1.5 text-[#625C53] hover:text-[#181615] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {mode !== 'reset' && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleSignIn}
                className="w-full py-2.5 px-4 bg-white border border-[#E6E1D7] rounded-sm text-sm font-medium text-[#181615] hover:border-[#9E7C38] transition-colors flex items-center justify-center gap-3 cursor-pointer min-h-[44px] disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.4H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z" />
                  <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.1-4 1.1-3.1 0-5.7-2.1-6.7-4.9H1.3v3.1C3.3 21.3 7.3 24 12 24z" />
                  <path fill="#FBBC05" d="M5.3 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.3C.5 8.2 0 10.1 0 12s.5 3.8 1.3 5.4l4-3.1z" />
                  <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.6l4 3.1c1-2.8 3.6-4.9 6.7-4.9z" />
                </svg>
                <span>{busy ? 'جاري التحويل...' : 'المتابعة باستخدام Google'}</span>
              </button>

              <div className="flex items-center gap-3 text-xs text-[#625C53]">
                <span className="h-px flex-1 bg-[#E6E1D7]" />
                <span>أو بالبريد الإلكتروني</span>
                <span className="h-px flex-1 bg-[#E6E1D7]" />
              </div>
            </>
          )}

          {mode === 'reset' && (
            <p className="text-xs text-[#625C53] leading-relaxed">
              أدخلي بريدك الإلكتروني وسنرسل لكِ رابطاً لإعادة تعيين كلمة المرور.
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#181615] mb-1">الاسم بالكامل</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#625C53] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: مريم أحمد"
                    className="w-full pr-9 pl-3 py-2.5 bg-white border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1">البريد الإلكتروني</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#625C53] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  autoComplete="email"
                  required
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  className="w-full pr-9 pl-3 py-2.5 bg-white border border-[#E6E1D7] rounded-sm text-sm text-right focus:border-[#9E7C38] focus:outline-none"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[#181615]">كلمة المرور</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-[11px] text-[#9E7C38] hover:underline cursor-pointer"
                    >
                      نسيت كلمة المرور؟
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#625C53] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="6 أحرف على الأقل"
                    className="w-full pr-9 pl-10 py-2.5 bg-white border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#625C53] hover:text-[#181615] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {errorMsg && (
              <p className="text-xs text-[#8E3B46] bg-[#FBEFF0] border border-[#E5C1C5] rounded-sm p-3 leading-relaxed">
                {errorMsg}
              </p>
            )}
            {infoMsg && (
              <p className="text-xs text-[#2A6F4E] bg-[#EEF6F2] border border-[#BDDCCC] rounded-sm p-3 leading-relaxed">
                {infoMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 bg-[#181615] text-[#FAF9F6] text-sm font-medium rounded-sm hover:bg-[#9E7C38] transition-colors cursor-pointer disabled:bg-[#C8C0B2]"
            >
              {busy
                ? 'جاري المعالجة...'
                : mode === 'login'
                ? 'تسجيل الدخول'
                : mode === 'register'
                ? 'إنشاء الحساب'
                : 'إرسال رابط الاستعادة'}
            </button>
          </form>

          <div className="pt-3 border-t border-[#E6E1D7] text-center text-xs text-[#625C53]">
            {mode === 'login' && (
              <p>
                ليس لديكِ حساب؟{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="text-[#181615] font-semibold hover:text-[#9E7C38] cursor-pointer"
                >
                  إنشاء حساب جديد
                </button>
              </p>
            )}
            {mode === 'register' && (
              <p>
                لديكِ حساب بالفعل؟{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-[#181615] font-semibold hover:text-[#9E7C38] cursor-pointer"
                >
                  تسجيل الدخول
                </button>
              </p>
            )}
            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="text-[#181615] font-semibold hover:text-[#9E7C38] cursor-pointer"
              >
                العودة لتسجيل الدخول
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
