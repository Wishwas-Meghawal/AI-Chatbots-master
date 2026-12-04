import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export function PageContainer({ children, className, variant = 'default', maxWidth = '7xl', ...props }) {
  const variants = {
    default: 'min-h-screen min-h-[100dvh] flex flex-col',
    centered: 'min-h-screen min-h-[100dvh] flex flex-col items-center justify-center px-4',
    split: 'min-h-screen min-h-[100dvh] flex',
    chat: 'h-[calc(100dvh-4rem)] flex overflow-hidden',
  };

  const maxWidthMap = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '3xl': 'max-w-3xl',
    '4xl': 'max-w-4xl',
    '5xl': 'max-w-5xl',
    '6xl': 'max-w-6xl',
    '7xl': 'max-w-7xl',
    full: 'max-w-full',
  };

  return (
    <motion.div
      className={cn(
        variants[variant],
        maxWidth !== 'full' && `mx-auto w-full ${maxWidthMap[maxWidth]}`,
        className
      )}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function Section({ children, className, spacing = 'default', ...props }) {
  const spacingMap = {
    none: '',
    sm: 'py-8',
    default: 'py-12 sm:py-16 lg:py-20',
    lg: 'py-16 sm:py-24 lg:py-32',
    xl: 'py-24 sm:py-32 lg:py-40',
  };

  return (
    <section className={cn(spacingMap[spacing], className)} {...props}>
      {children}
    </section>
  );
}

export function Container({ children, className, ...props }) {
  return (
    <div className={cn('w-full px-4 sm:px-6 lg:px-8', className)} {...props}>
      {children}
    </div>
  );
}