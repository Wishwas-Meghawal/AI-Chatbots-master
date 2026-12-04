import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bot, Home, Compass, ArrowLeft, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/ui/Logo';
import { GradientGlow } from '@/components/ui/GradientGlow';

export default function NotFound() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-[calc(100dvh-4rem)] flex items-center justify-center px-4 py-16 sm:px-6 lg:px-8 relative overflow-hidden"
    >
      <GradientGlow intensity="subtle" color="accent" className="pointer-events-none" />
      <GradientGlow position="top-right" color="cyan" size="lg" className="pointer-events-none" />

      <div className="relative z-10 max-w-md w-full text-center space-y-8 p-8 sm:p-12 rounded-3xl bg-[rgb(var(--surface-1))] border border-[rgb(var(--border-default))] shadow-xl">
        {/* Floating Robot Icon */}
        <motion.div
          className="relative inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-[rgb(var(--accent))/10] border border-[rgb(var(--accent))/20] mx-auto shadow-inner"
          whileHover={{ rotate: 12, scale: 1.05 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        >
          <Bot className="w-10 h-10 text-[rgb(var(--accent))]" />
          <motion.span
            className="absolute -top-1 -right-1 flex h-4 w-4"
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
          >
            <span className="animate-ping absolute inset-0 rounded-full bg-[rgb(var(--destructive))] opacity-75" />
            <span className="relative inline-flex rounded-full h-4 w-4 bg-[rgb(var(--destructive))] text-[10px] text-white font-bold items-center justify-center">!</span>
          </motion.span>
        </motion.div>

        {/* 404 Title */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <span className="text-6xl sm:text-7xl font-extrabold bg-gradient-to-r from-[rgb(var(--accent))] via-cyan-400 to-emerald-400 bg-clip-text text-transparent">
            404
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-[rgb(var(--foreground))]">
            Lost in AI Persona Space?
          </h1>
          <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))] leading-relaxed">
            The page or conversation route you requested could not be located.
            It might have been removed, renamed, or is currently out of scope.
          </p>
        </motion.div>

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="pt-2 flex flex-col sm:flex-row gap-3 justify-center"
        >
          <Button size="lg" asChild>
            <Link to="/" className="flex items-center justify-center space-x-2">
              <Home className="w-4 h-4" />
              <span>Return Home</span>
            </Link>
          </Button>
          <Button variant="outline" size="lg" asChild>
            <Link to="/" className="flex items-center justify-center space-x-2">
              <Compass className="w-4 h-4" />
              <span>Explore Bots</span>
            </Link>
          </Button>
        </motion.div>

        {/* Search hint */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="pt-6 border-t border-[rgb(var(--border-default))]"
        >
          <p className="text-xs text-[rgb(var(--muted-foreground))/70] flex items-center justify-center gap-1.5">
            <Search className="w-3.5 h-3.5" />
            <span>Try navigating from the home page or check the URL</span>
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
}