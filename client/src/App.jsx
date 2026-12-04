import { Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { TooltipProvider } from '@radix-ui/react-tooltip';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ChatPage from './pages/ChatPage';
import Admin from './pages/Admin';
import NotFound from './pages/NotFound';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineBanner } from './components/OfflineBanner';
import { Toaster } from './components/ui/toaster';
import { useAuth } from './hooks/useAuth';
import { useSocket } from './hooks/useSocket';
import { useTheme } from './hooks/useTheme';

const pageTitles = {
  '/': 'Multi-Bot AI Chat Platform',
  '/login': 'Sign In | Multi-Bot AI',
  '/signup': 'Create Account | Multi-Bot AI',
  '/chat': 'Chat | Multi-Bot AI',
  '/admin': 'Admin Panel | Multi-Bot AI',
};

function getPageTitle(pathname) {
  if (pathname.startsWith('/chat/')) return 'Chat | Multi-Bot AI';
  return pageTitles[pathname] || 'Multi-Bot AI Chat Platform';
}

export default function App() {
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { isConnected } = useSocket();
  const { isDark } = useTheme();
  const isChatRoute = location.pathname.startsWith('/chat');

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider>
        <>
          <title>{getPageTitle(location.pathname)}</title>
          <meta name="theme-color" content={isDark ? '#0A0C10' : '#F8FAFC'} />
          <meta name="description" content="Multi-Bot AI Chat Platform - Specialized AI personas with topic guard enforcement" />

          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-[rgb(var(--accent))] focus:text-[rgb(var(--accent-foreground))] focus:text-sm focus:font-semibold focus:shadow-lg"
          >
            Skip to main content
          </a>

          <ErrorBoundary>
            <div className="min-h-screen min-h-[100dvh] flex flex-col bg-[rgb(var(--background))] text-[rgb(var(--foreground))] transition-colors duration-200">
              <OfflineBanner isConnected={isConnected} />
              <Toaster />

              {/* Top Navbar */}
              <Navbar />

              {/* Main Content Area with Page Transitions */}
              <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col relative overflow-x-clip focus:outline-none">
                <AnimatePresence mode="wait">
                  <Routes key={location.pathname} location={location}>
                    {/* Public Routes */}
                    <Route path="/" element={<Home />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/signup" element={<Signup />} />

                    {/* Protected Route for Bot Chat */}
                    <Route
                      path="/chat/:slug"
                      element={
                        <ProtectedRoute>
                          <ChatPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Protected Route for Admin Dashboard */}
                    <Route
                      path="/admin"
                      element={
                        <ProtectedRoute adminOnly={true}>
                          <Admin />
                        </ProtectedRoute>
                      }
                    />

                    {/* 404 Route */}
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </AnimatePresence>
              </main>

              {/* Footer (Rendered on Home, Login, Signup) */}
              {!isChatRoute && !isAuthenticated && (
                <footer className="border-t border-[rgb(var(--border-default))] py-6 text-center text-xs text-[rgb(var(--muted-foreground))] transition-colors shrink-0">
                  <p>Multi-Bot AI Chat Platform &copy; {new Date().getFullYear()} &bull; Built with React, Vite & Tailwind CSS</p>
                </footer>
              )}
            </div>
          </ErrorBoundary>
        </>
      </TooltipProvider>
    </MotionConfig>
  );
}