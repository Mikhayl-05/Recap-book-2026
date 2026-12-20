import React from 'react';
import { RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected error occurred.' };
  }

  componentDidCatch(error: Error): void {
    console.error('Notebook ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-[100dvh] bg-[#244735] flex items-center justify-center p-6 text-[#FBF7EE]">
          <div className="max-w-sm w-full rounded-2xl bg-[#12261c] border border-white/15 p-6 text-center space-y-4 shadow-2xl">
            <h1 className="font-serif text-[22px] font-semibold">Oops, ada kendala sementara</h1>
            <p className="font-display text-[13px] text-[#EEF6EF]/80 leading-relaxed">
              Muat ulang halaman untuk melanjutkan membuka 2026 Recap Notebook Anda.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 min-h-[44px] rounded-full bg-[#FBF7EE] text-[#162844] font-display font-semibold text-[13px] cursor-pointer hover:bg-white transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Muat Ulang</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
