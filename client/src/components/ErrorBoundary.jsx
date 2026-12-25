import { Component } from 'react';
import { Warning } from '@phosphor-icons/react/Warning';
import { ArrowsClockwise } from '@phosphor-icons/react/ArrowsClockwise';
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen bg-gray-50 dark:bg-neutral-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full text-center">
          <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Warning size={28} className="text-red-400" />
          </div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Something went wrong</h1>
          <p className="text-gray-500 dark:text-neutral-400 text-sm mb-6 leading-relaxed">
            An unexpected error occurred. Refresh the page to try again. If the problem
            persists, clear your browser cache.
          </p>
          {this.state.error?.message && (
            <p className="text-xs text-red-400 bg-red-500/10 rounded-lg px-4 py-2 mb-6 font-mono text-left break-all">
              {this.state.error.message}
            </p>
          )}
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white font-semibold px-5 py-2.5 rounded-xl transition-colors"
          >
            <ArrowsClockwise size={16} />
            Reload Page
          </button>
        </div>
      </div>
    );
  }
}
