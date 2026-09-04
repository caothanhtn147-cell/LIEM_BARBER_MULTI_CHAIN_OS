import React from 'react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null, showDetails: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("[Sentinel ErrorBoundary] Caught UI Error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  // 🛡️ Selective Quarantine Reset (Khôi phục an toàn, bảo tồn 100% dữ liệu tiệm & bill)
  handleSafeReset = () => {
    try {
      // List of UI-only cache keys to quarantine & clear
      const uiCacheKeys = ['LIEM_CURRENT_THEME_V3', 'LIEM_THEME_SCALE_MODE', 'LIEM_MODULE_CONFIG_V2'];
      uiCacheKeys.forEach(k => localStorage.removeItem(k));
      sessionStorage.clear();
      // Reload cleanly without broken query params
      window.location.href = window.location.origin + window.location.pathname;
    } catch(e) {
      window.location.reload();
    }
  };

  // ⚠️ Hard Reset (Khôi phục toàn bộ về ban đầu)
  handleHardReset = () => {
    if (window.confirm("Sư Phụ/Boss có chắc muốn đưa toàn bộ hệ thống về cài đặt ban đầu?")) {
      try {
        localStorage.clear();
        sessionStorage.clear();
        window.location.href = window.location.origin + window.location.pathname;
      } catch(e) {
        window.location.reload();
      }
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0a0d14] text-white flex items-center justify-center p-4 sm:p-6 text-center select-none">
          <div className="max-w-md w-full bg-[#121824] border-2 border-amber-500/60 rounded-3xl p-6 sm:p-8 space-y-4 shadow-2xl">
            <div className="w-16 h-16 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto text-3xl">
              ❤️‍🔥
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white uppercase tracking-wider">
              LIEM BARBER SHOP OS
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Trình duyệt phát hiện dữ liệu đệm cũ hoặc cấu hình vừa được cập nhật. Bấm nút dưới đây để làm sạch và mở lại app sáng mượt 100%!
            </p>

            <div className="space-y-2">
              <button
                onClick={this.handleSafeReset}
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-black font-black text-xs uppercase tracking-wider shadow-xl shadow-amber-500/25 transition transform hover:scale-105"
              >
                🛡️ Khôi Phục An Toàn (Giữ Nguyên Dữ Liệu)
              </button>

              <button
                onClick={this.handleHardReset}
                className="w-full py-2 px-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-rose-500/40 text-[11px] font-bold text-slate-400 hover:text-rose-300 transition"
              >
                ⚠️ Reset Toàn Bộ Về Mặc Định Gốc
              </button>
            </div>

            {/* Error diagnostics accordion */}
            {this.state.error && (
              <div className="pt-2 text-left">
                <button
                  type="button"
                  onClick={() => this.setState(prev => ({ showDetails: !prev.showDetails }))}
                  className="text-[10px] text-slate-500 hover:text-amber-400 underline block mx-auto"
                >
                  {this.state.showDetails ? 'Ẩn thông số kỹ thuật' : '🔍 Xem chi tiết lỗi kỹ thuật'}
                </button>
                {this.state.showDetails && (
                  <div className="mt-2 p-3 bg-black/90 rounded-xl border border-rose-500/40 text-[10px] text-rose-300 font-mono overflow-x-auto max-h-36">
                    <div>{this.state.error.toString()}</div>
                    {this.state.errorInfo?.componentStack && (
                      <div className="text-slate-500 mt-1 text-[9px] whitespace-pre-wrap">{this.state.errorInfo.componentStack}</div>
                    )}
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

