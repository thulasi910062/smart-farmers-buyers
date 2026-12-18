import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('SMART FARMER ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F5F4EC] p-6">
          <div className="max-w-md w-full bg-white border border-[#174D32]/15 rounded-2xl p-8 text-center">
            <AlertTriangle className="w-10 h-10 text-[#E9A23B] mx-auto mb-4" />
            <h1 className="text-xl font-bold text-[#174D32] mb-2">Something went wrong</h1>
            <p className="text-sm text-[#55665B] mb-6">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#174D32] text-white text-sm font-medium rounded-lg hover:bg-[#103824] transition-colors cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
