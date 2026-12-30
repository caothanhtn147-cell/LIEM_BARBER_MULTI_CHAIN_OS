import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

/**
 * Safe Recovery ErrorBoundary — NEVER clears origin storage or wipes Dexie IndexedDB!
 */
export class HeritageErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  public state: State = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected UI error' };
  }

  public render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="min-h-[100dvh] bg-heritage-ink text-heritage-ivory flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-heritage-leather border border-heritage-brass/30 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-3 text-heritage-brass">
            <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            <h1 className="font-display text-xl font-bold text-heritage-ivory">Phát Hiện Sự Cố Hiển Thị</h1>
          </div>
          <p className="text-sm text-heritage-parchment mb-3">
            Dữ liệu bán hàng và lịch hẹn trong IndexedDB vẫn được bảo toàn nguyên vẹn (hệ thống không tự ý xóa bộ nhớ cục bộ).
          </p>
          <pre className="text-xs font-mono bg-heritage-ink border border-heritage-ivory/10 rounded-xl p-3 mb-4 overflow-x-auto text-red-300">
            {this.state.message}
          </pre>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-tactile w-full h-11 rounded-xl bg-heritage-brass text-heritage-ink font-bold text-sm inline-flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Tải Lại Giao Diện An Toàn</span>
          </button>
        </div>
      </div>
    );
  }
}
