import React, { useEffect, ErrorInfo, ReactNode } from 'react';
import { useAppStore } from './store/useAppStore';
import { Level1 } from './components/Level1';
import { Level2 } from './components/Level2';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<{ children: ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-lg p-6 max-w-md">
            <h1 className="text-2xl font-bold text-red-600 mb-4">Error</h1>
            <p className="text-gray-700 mb-4">{this.state.error?.message || 'An error occurred'}</p>
            <button
              onClick={() => {
                localStorage.removeItem('levelup-storage');
                window.location.reload();
              }}
              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
            >
              Clear Data & Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function App() {
  const currentLevel = useAppStore((state) => state.currentLevel);
  const initialize = useAppStore((state) => state.initialize);

  useEffect(() => {
    try {
      // Initialize and recalculate timers on mount
      initialize();
    } catch (error) {
      console.error('Initialization error:', error);
    }
  }, [initialize]);

  // Fallback if store is not ready
  if (currentLevel === undefined) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-6 max-w-md text-center">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Loading...</h1>
          <p className="text-gray-600 mb-4">Initializing app...</p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen">
        {currentLevel === 1 ? <Level1 /> : <Level2 />}
      </div>
    </ErrorBoundary>
  );
}

export default App;

