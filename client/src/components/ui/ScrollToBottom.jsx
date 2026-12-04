import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export function ScrollToBottom({ onClick, className, isStreaming = false }) {
  return (
    <motion.button
      onClick={onClick}
      type="button"
      className={cn(
        'absolute bottom-24 sm:bottom-28 right-4 sm:right-6 z-20 flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 px-3 py-2 rounded-full',
        'bg-[rgb(var(--surface-1))] border border-[rgb(var(--border-default))]',
        'text-[rgb(var(--foreground))] text-sm font-medium',
        'shadow-lg hover:bg-[rgb(var(--surface-2))] hover:border-[rgb(var(--border-strong))]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--ring))] focus-visible:ring-offset-2',
        'transition-all duration-200',
        className
      )}
      initial={{ opacity: 0, y: 20, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      aria-label="Scroll to latest message"
    >
      <ChevronDown className={cn('w-4 h-4', isStreaming && 'animate-bounce')} />
      <span className="hidden sm:inline">Latest</span>
    </motion.button>
  );
}