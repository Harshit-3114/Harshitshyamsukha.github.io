import React from 'react';
import Icon from './Icon.jsx';

/**
 * ERROR BOUNDARY: one tab crashing renders this panel instead of a
 * white screen. The wrapping .tab-content-wrap remounts per tab, so
 * switching tabs clears the error; "Try again" remounts the current
 * view; "Back to About" navigates home.
 */
export default class ErrorBoundary extends React.Component {
  state = { error: null, resetKey: 0 };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('View error:', error, info?.componentStack);
  }

  reset = () => {
    this.setState((s) => ({ error: null, resetKey: s.resetKey + 1 }));
  };

  render() {
    const { error, resetKey } = this.state;
    if (!error) {
      return <React.Fragment key={resetKey}>{this.props.children}</React.Fragment>;
    }
    return (
      <div className="error-fallback" role="alert">
        <div className="error-fallback-icon"><Icon name="terminal" size={20} /></div>
        <h2 className="error-fallback-title">This view ran aground</h2>
        <p className="error-fallback-text">
          Something in this section crashed. The rest of the portfolio is fine:
          try again, or head back to About.
        </p>
        <div className="error-fallback-actions">
          <button type="button" className="btn" onClick={this.reset}>
            <span className="btn-label">Try again</span>
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => this.props.onNavigate?.('about')}>
            <span className="btn-label">Back to About</span>
          </button>
        </div>
      </div>
    );
  }
}
