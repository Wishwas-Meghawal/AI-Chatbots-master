import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export function GradientGlow({ className, intensity = 'subtle', color = 'accent', children, ...props }) {
  const intensityMap = {
    subtle: 'opacity-30 blur-3xl',
    medium: 'opacity-50 blur-3xl',
    strong: 'opacity-70 blur-[120px]',
  };

  const colorMap = {
    accent: 'bg-[rgb(var(--accent))]',
    amber: 'bg-amber-500',
    emerald: 'bg-emerald-500',
    cyan: 'bg-cyan-500',
    violet: 'bg-violet-500',
    indigo: 'bg-indigo-500',
  };

  return (
    <div className={cn('relative', className)} {...props}>
      <motion.div
        className={cn(
          'absolute inset-0 rounded-[inherit] -z-10',
          'pointer-events-none',
          intensityMap[intensity],
          colorMap[color] || colorMap.accent
        )}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      />
      {children}
    </div>
  );
}

export function RadialGlow({ className, position = 'center', color = 'accent', size = 'lg', ...props }) {
  const sizeMap = {
    sm: 'w-64 h-64',
    default: 'w-96 h-96',
    lg: 'w-[320px] h-[320px]',
    xl: 'w-[480px] h-[480px]',
  };

  const positionMap = {
    center: 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
    top: 'top-0 left-1/2 -translate-x-1/2',
    bottom: 'bottom-0 left-1/2 -translate-x-1/2',
    left: 'top-1/2 left-0 -translate-y-1/2',
    right: 'top-1/2 right-0 -translate-y-1/2',
    'top-left': 'top-0 left-0',
    'top-right': 'top-0 right-0',
    'bottom-left': 'bottom-0 left-0',
    'bottom-right': 'bottom-0 right-0',
  };

  const colorMap = {
    accent: 'bg-gradient-to-r from-[rgb(var(--accent))] to-transparent opacity-10',
    amber: 'bg-gradient-to-r from-amber-500 to-transparent opacity-10',
    emerald: 'bg-gradient-to-r from-emerald-500 to-transparent opacity-10',
    cyan: 'bg-gradient-to-r from-cyan-500 to-transparent opacity-10',
    violet: 'bg-gradient-to-r from-violet-500 to-transparent opacity-10',
    indigo: 'bg-gradient-to-r from-indigo-500 to-transparent opacity-10',
  };

  return (
    <motion.div
      className={cn(
        'absolute rounded-full blur-3xl pointer-events-none -z-10',
        sizeMap[size],
        positionMap[position],
        colorMap[color] || colorMap.accent,
        className
      )}
      initial={{ scale: 0.5, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 1.2, ease: 'easeOut' }}
      {...props}
    />
  );
}