import { cn } from '@/lib/utils';

const colorMap = {
  gym: 'amber',
  health: 'emerald',
  coding: 'cyan',
  creative: 'violet',
  tutor: 'indigo',
  default: 'slate',
};

const colorClasses = {
  amber: 'bg-amber-500/15 text-amber-400 border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300',
  emerald: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300',
  cyan: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30 dark:bg-cyan-500/10 dark:text-cyan-300',
  violet: 'bg-violet-500/15 text-violet-400 border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-300',
  indigo: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300',
  slate: 'bg-slate-500/15 text-slate-400 border-slate-500/30 dark:bg-slate-500/10 dark:text-slate-300',
};

const glowClasses = {
  amber: 'shadow-amber-500/10',
  emerald: 'shadow-emerald-500/10',
  cyan: 'shadow-cyan-500/10',
  violet: 'shadow-violet-500/10',
  indigo: 'shadow-indigo-500/10',
  slate: 'shadow-slate-500/10',
};

export function IconChip({ icon: Icon, className, botType = 'default', size = 'default', glow = false }) {
  const color = colorMap[botType] || colorMap.default;
  const baseClasses = colorClasses[color] || colorClasses.slate;
  const glowClass = glow ? glowClasses[color] || glowClasses.slate : '';

  const sizeMap = {
    sm: 'w-8 h-8 text-xs',
    default: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-lg',
  };

  return (
    <div
      className={cn(
        'inline-flex items-center justify-center rounded-xl border shadow-inner',
        'transition-all duration-200',
        baseClasses,
        glowClass,
        sizeMap[size],
        className
      )}
    >
      <Icon className="w-full h-full" />
    </div>
  );
}