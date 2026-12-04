import { Bot } from 'lucide-react';
import { motion } from 'framer-motion';

export function Logo({ className, size = 'default', showText = true }) {
  const sizeMap = {
    sm: { icon: 4, text: 'text-sm' },
    default: { icon: 5, text: 'text-base' },
    lg: { icon: 6, text: 'text-lg' },
    xl: { icon: 7, text: 'text-xl' },
  };

  const { icon, text } = sizeMap[size];

  return (
    <span className={className}>
      <motion.div
        className="inline-flex items-center justify-center rounded-xl bg-gradient-to-tr from-[rgb(var(--accent))] to-cyan-400 text-[rgb(var(--accent-foreground))] shadow-lg"
        style={{
          width: `${icon * 4}px`,
          height: `${icon * 4}px`,
        }}
        initial={{ scale: 0.8, rotate: -12 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
      >
        <Bot className={`w-${icon} h-${icon}`} />
      </motion.div>
      {showText && (
        <span className={`ml-2 font-bold bg-gradient-to-r from-[rgb(var(--foreground))] via-[rgb(var(--accent))] to-cyan-400 bg-clip-text text-transparent ${text}`}>
          Multi-Bot AI
        </span>
      )}
    </span>
  );
}