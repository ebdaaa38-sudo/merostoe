import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'حدث خطأ غير متوقع.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('App ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'حدث خطأ غير متوقع أثناء تحميل الصفحة. يمكنك إعادة المحاولة.';
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string };
        if (parsed?.error?.includes('Missing or insufficient permissions')) {
          friendly = 'ليس لديكِ صلاحية لإتمام هذا الإجراء. تأكدي من تسجيل الدخول بالحساب الصحيح.';
        } else if (parsed?.error?.includes('Quota exceeded')) {
          friendly = 'تم الوصول للحد اليومي للبيانات مؤقتاً، يرجى المحاولة غداً.';
        }
      } catch {
        // Use generic Arabic message
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] px-6 text-center">
          <div className="max-w-md w-full bg-white border border-[#E6E1D7] p-8 rounded-sm">
            <h2 className="font-display text-2xl font-bold text-[#181615] mb-3">
              عفواً، حدث خلل بسيط
            </h2>
            <p className="text-sm text-[#625C53] leading-relaxed mb-6">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#181615] text-white text-sm font-medium rounded-sm hover:bg-[#2F2B28] transition-colors cursor-pointer"
            >
              إعادة تحميل الموقع
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
