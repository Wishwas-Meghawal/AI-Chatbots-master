'use client';

import { useTheme } from '@/hooks/useTheme';
import { Moon, Sun, Monitor } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';

export function ThemeToggle({ variant = 'dropdown', className, ...props }) {
  const { theme, isDark, setTheme, toggleTheme } = useTheme();

  if (variant === 'simple') {
    return (
      <motion.button
        onClick={toggleTheme}
        type="button"
        className={cn(
          'inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] p-2 rounded-xl text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))] hover:bg-[rgb(var(--surface-2))] border border-[rgb(var(--border-default))] transition-all',
          className
        )}
        aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        {...props}
      >
        <motion.div
          initial={false}
          animate={{ rotate: isDark ? 180 : 0, scale: [1, 0.8, 1] }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[rgb(var(--accent))]" />}
        </motion.div>
      </motion.button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <motion.button
          type="button"
          className={cn(
            'inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] p-2 rounded-xl text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))] hover:bg-[rgb(var(--surface-2))] border border-[rgb(var(--border-default))] transition-all',
            className
          )}
          aria-label="Theme options"
          {...props}
        >
          <motion.div
            initial={false}
            animate={{ rotate: isDark ? 180 : 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[rgb(var(--accent))]" />}
          </motion.div>
        </motion.button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem
          onClick={() => setTheme('dark')}
          className={cn('flex items-center space-x-2', theme === 'dark' && 'bg-[rgb(var(--accent-muted))] text-[rgb(var(--accent))]')}
        >
          <Moon className="w-4 h-4" />
          <span>Dark</span>
          {theme === 'dark' && <span className="ml-auto text-xs text-[rgb(var(--accent))]">Active</span>}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setTheme('light')}
          className={cn('flex items-center space-x-2', theme === 'light' && 'bg-[rgb(var(--accent-muted))] text-[rgb(var(--accent))]')}
        >
          <Sun className="w-4 h-4" />
          <span>Light</span>
          {theme === 'light' && <span className="ml-auto text-xs text-[rgb(var(--accent))]">Active</span>}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setTheme('system')}
          className={cn('flex items-center space-x-2', theme === 'system' && 'bg-[rgb(var(--accent-muted))] text-[rgb(var(--accent))]')}
        >
          <Monitor className="w-4 h-4" />
          <span>System</span>
          {theme === 'system' && <span className="ml-auto text-xs text-[rgb(var(--accent))]">Active</span>}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}