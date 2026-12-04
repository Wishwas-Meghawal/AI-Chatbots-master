import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  illustration,
  variant = 'default',
}) {
  const variants = {
    default: 'bg-[rgb(var(--surface-1))] border border-[rgb(var(--border-default))]',
    elevated: 'bg-[rgb(var(--surface-2))] border border-[rgb(var(--border-default))] shadow-lg',
    subtle: 'bg-transparent border-none',
  };

  return (
    <motion.div
      className={cn(
        'flex flex-col items-center justify-center text-center rounded-2xl p-8 sm:p-12',
        variants[variant],
        className
      )}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      {illustration ? (
        <div className="mb-6">{illustration}</div>
      ) : Icon ? (
        <motion.div
          className="w-16 h-16 rounded-2xl bg-[rgb(var(--accent-muted))] border border-[rgb(var(--accent))/20] flex items-center justify-center text-3xl mb-6"
          initial={{ scale: 0.8, rotate: -6 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.1 }}
        >
          <Icon className="w-8 h-8 text-[rgb(var(--accent))]" />
        </motion.div>
      ) : null}

      <div className="space-y-3 max-w-md">
        {title && (
          <motion.h3
            className="text-lg sm:text-xl font-bold text-[rgb(var(--foreground))]"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.3 }}
          >
            {title}
          </motion.h3>
        )}
        {description && (
          <motion.p
            className="text-sm text-[rgb(var(--muted-foreground))] leading-relaxed"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.3 }}
          >
            {description}
          </motion.p>
        )}
        {action && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.3 }}
            className="mt-4"
          >
            {action}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

export function EmptyStateWithChips({ chips = [], ...props }) {
  return (
    <EmptyState {...props}>
      {chips.length > 0 && (
        <motion.div
          className="mt-6 flex flex-wrap items-center justify-center gap-2.5 max-w-xl"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.4 }}
        >
          {chips.map((chip, index) => (
            <motion.button
              key={chip.label || index}
              type="button"
              className="text-left min-h-[44px] sm:min-h-0 px-3.5 py-2.5 sm:py-2 rounded-xl text-xs sm:text-sm bg-[rgb(var(--surface-2))] hover:bg-[rgb(var(--accent-muted))] text-[rgb(var(--foreground))] hover:text-[rgb(var(--accent))] border border-[rgb(var(--border-default))] hover:border-[rgb(var(--accent))/30] shadow-sm active:scale-[0.98] transition-all"
              onClick={chip.onClick}
              disabled={chip.disabled}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + index * 0.06, duration: 0.3 }}
            >
              {chip.icon && <chip.icon className="mr-1.5 w-3.5 h-3.5" />}
              {chip.label}
            </motion.button>
          ))}
        </motion.div>
      )}
    </EmptyState>
  );
}