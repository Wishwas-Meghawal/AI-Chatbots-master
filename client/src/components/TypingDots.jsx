import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export default function TypingDots({ className, variant = 'dots' }) {
  if (variant === 'shimmer') {
    return (
      <motion.div
        className={cn('h-4 w-48 bg-[rgb(var(--surface-3))] rounded-xl overflow-hidden', className)}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <motion.div
          className="h-full bg-gradient-to-r from-[rgb(var(--surface-3))] via-[rgb(var(--accent))/10] to-[rgb(var(--surface-3))] rounded-xl"
          animate={{ x: ['-100%', '100%'] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
        />
      </motion.div>
    );
  }

  return (
    <motion.div
      className={cn('flex items-center space-x-1 px-3 py-2 bg-[rgb(var(--surface-2))] border border-[rgb(var(--border-default))] rounded-2xl w-fit', className)}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.2 }}
    >
      <motion.span
        className="w-2 h-2 rounded-full bg-[rgb(var(--accent))]"
        animate={{ scale: [1, 0.5, 1], opacity: [1, 0.4, 1] }}
        transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
      />
      <motion.span
        className="w-2 h-2 rounded-full bg-[rgb(var(--accent))]"
        animate={{ scale: [1, 0.5, 1], opacity: [1, 0.4, 1] }}
        transition={{ duration: 0.6, repeat: Infinity, delay: 0.15 }}
      />
      <motion.span
        className="w-2 h-2 rounded-full bg-[rgb(var(--accent))]"
        animate={{ scale: [1, 0.5, 1], opacity: [1, 0.4, 1] }}
        transition={{ duration: 0.6, repeat: Infinity, delay: 0.3 }}
      />
    </motion.div>
  );
}