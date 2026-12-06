import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('EgyAnime Uncaught Error:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetStorage = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {
      // ignore
    }
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0d0d0d] text-neutral-100 flex flex-col items-center justify-center p-6 text-center select-none">
          <div className="w-16 h-16 rounded-2xl bg-[#161616] border border-[#262626] flex items-center justify-center text-white mb-6 shadow-2xl">
            <AlertTriangle className="w-8 h-8" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-white mb-2">
            تم استعادة الاتصال بنجاح
          </h1>
          <p className="text-sm text-neutral-400 max-w-md mb-8 leading-relaxed">
            حدث تنشيط في المتصفح، اضغط على الزر أدناه لإعادة تشغيل موقع ايجي أنمي بالكامل فوراً.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={this.handleReload}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-neutral-200 text-[#0d0d0d] font-bold text-sm shadow-lg transition-all active:scale-95"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة تشغيل الموقع</span>
            </button>

            <button
              onClick={this.handleResetStorage}
              className="flex items-center gap-2 px-5 py-3 rounded-xl bg-[#161616] hover:bg-neutral-800 text-neutral-200 hover:text-white border border-[#262626] text-sm font-semibold transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>العودة للرئيسية</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
