import { motion, AnimatePresence } from 'framer-motion';
import { WifiOff, Wifi, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function OfflineBanner({ isConnected }) {
  if (isConnected) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: 'auto', opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        className={cn(
          'fixed top-16 left-0 right-0 z-50 px-4 py-2',
          'bg-[rgb(var(--warning))] text-[rgb(var(--warning-foreground))]',
          'flex items-center justify-center gap-2',
          'text-sm font-medium',
          'border-b border-[rgb(var(--warning))/30]',
          'shadow-lg'
        )}
        transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
        role="alert"
        aria-live="polite"
      >
        <WifiOff className="w-4 h-4 animate-pulse" />
        <span>Connection lost. Reconnecting...</span>
        <Loader2 className="w-4 h-4 animate-spin" />
      </motion.div>
    </AnimatePresence>
  );
}