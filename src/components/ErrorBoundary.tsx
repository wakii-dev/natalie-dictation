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
      message: error?.message || 'Đã xảy ra lỗi không mong muốn.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FFF9EC] text-[#1A3A5C] p-6">
          <div className="max-w-md w-full bg-white border-[3px] border-[#1A3A5C] rounded-2xl shadow-[6px_6px_0_#1A3A5C] p-6 text-center space-y-4">
            <h1 className="text-xl font-extrabold">Có lỗi kết nối dữ liệu</h1>
            <p className="text-sm text-[#5C7A99] break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-extrabold text-white bg-[#1769AA] border-[2.5px] border-[#1A3A5C] rounded-full shadow-[3px_3px_0_#1A3A5C] hover:bg-[#12558B]"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
