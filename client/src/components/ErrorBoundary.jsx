import { useState, useEffect, Component } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCw, Home, Shield } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { Link } from 'react-router-dom';

class ErrorBoundary extends Component {
  state = { hasError: false, error: null, errorInfo: null };

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="min-h-[calc(100dvh-4rem)] flex items-center justify-center px-4 py-16 sm:px-6 lg:px-8"
        >
          <div className="max-w-md w-full text-center space-y-6 p-8 sm:p-10 rounded-3xl bg-[rgb(var(--surface-1))] border border-[rgb(var(--border-default))] shadow-xl">
            <div className="relative inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-[rgb(var(--destructive))/10] border border-[rgb(var(--destructive))/20] text-[rgb(var(--destructive))] mx-auto shadow-inner group">
              <AlertTriangle className="w-10 h-10 group-hover:rotate-12 transition-transform duration-300" />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[rgb(var(--foreground))]">
                Something went wrong
              </h1>
              <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))] leading-relaxed">
                We encountered an unexpected error. The team has been notified.
              </p>
              {this.state.error && (
                <details className="mt-4 text-left p-3 rounded-lg bg-[rgb(var(--surface-2))] border border-[rgb(var(--border-default))] text-xs font-mono text-[rgb(var(--muted-foreground))]">
                  <summary className="cursor-pointer font-medium text-[rgb(var(--foreground))] mb-2">Error details</summary>
                  <pre className="whitespace-pre-wrap">{this.state.error?.toString()}</pre>
                  {this.state.errorInfo?.componentStack && (
                    <>
                      <hr className="my-2 border-[rgb(var(--border-default))]" />
                      <pre className="whitespace-pre-wrap">{this.state.errorInfo.componentStack}</pre>
                    </>
                  )}
                </details>
              )}
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                onClick={this.handleReload}
                className="inline-flex items-center justify-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-[rgb(var(--accent))] hover:bg-[rgb(var(--accent))]/90 text-[rgb(var(--accent-foreground))] shadow-md shadow-[rgb(var(--accent))]/20 active:scale-95 transition-all"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reload Page</span>
              </Button>
              <Button
                variant="outline"
                asChild
                className="inline-flex items-center justify-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-semibold"
              >
                <Link to="/">
                  <Home className="w-4 h-4" />
                  <span>Go Home</span>
                </Link>
              </Button>
            </div>
          </div>
        </motion.div>
      );
    }

    return this.props.children;
  }
}

export { ErrorBoundary };