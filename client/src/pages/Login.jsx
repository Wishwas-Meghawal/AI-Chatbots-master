import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import { Eye, EyeOff, Mail, Lock, AlertCircle, Loader2, ArrowRight, CheckCircle2, XCircle, Sparkles, Shield, Zap, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Logo } from '@/components/ui/Logo';
import { IconChip } from '@/components/ui/IconChip';
import { GradientGlow } from '@/components/ui/GradientGlow';
import { Separator } from '@/components/ui/separator';
import { Dumbbell, Code, HeartPulse } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({ email: '', password: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false });

  const emailRef = useRef(null);
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/';

  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  useEffect(() => {
    emailRef.current?.focus();
  }, []);

  const validateEmail = (value) => {
    if (!value.trim()) return 'Email is required';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) return 'Please enter a valid email address';
    return '';
  };

  const validatePassword = (value) => {
    if (!value) return 'Password is required';
    return '';
  };

  const handleEmailChange = (e) => {
    const value = e.target.value;
    setEmail(value);
    if (touched.email) {
      setFieldErrors(prev => ({ ...prev, email: validateEmail(value) }));
    }
    if (error) setError('');
  };

  const handleEmailBlur = () => {
    setTouched(prev => ({ ...prev, email: true }));
    setFieldErrors(prev => ({ ...prev, email: validateEmail(email) }));
  };

  const handlePasswordChange = (e) => {
    const value = e.target.value;
    setPassword(value);
    if (touched.password) {
      setFieldErrors(prev => ({ ...prev, password: validatePassword(value) }));
    }
    if (error) setError('');
  };

  const handlePasswordBlur = () => {
    setTouched(prev => ({ ...prev, password: true }));
    setFieldErrors(prev => ({ ...prev, password: validatePassword(password) }));
  };

  const validateForm = () => {
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    setFieldErrors({ email: emailError, password: passwordError });
    setTouched({ email: true, password: true });
    return !emailError && !passwordError;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(from, { replace: true });
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Failed to log in. Please check your credentials.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.08 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] } },
  };

  return (
    <motion.div
      className="min-h-[calc(100dvh-4rem)] flex"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {/* Visual Panel - Desktop only */}
      <motion.div
        className="hidden lg:flex lg:w-1/2 flex-col items-center justify-center p-8 lg:p-16 bg-gradient-to-b from-[rgb(var(--surface-1))] to-[rgb(var(--surface-2))] border-r border-[rgb(var(--border-default))] relative overflow-hidden"
        variants={itemVariants}
      >
        <GradientGlow intensity="subtle" color="accent" className="absolute inset-0 pointer-events-none" />
        <GradientGlow position="top-left" color="amber" size="lg" className="absolute pointer-events-none" />
        <GradientGlow position="bottom-right" color="emerald" size="lg" className="absolute pointer-events-none" />

        <div className="relative z-10 max-w-sm w-full text-center">
          <Logo size="xl" className="mb-8 mx-auto" />

          <h2 className="text-3xl lg:text-4xl font-extrabold tracking-tight text-[rgb(var(--foreground))] mb-4">
            Specialized AI that{' '}
            <span className="text-[rgb(var(--accent))]">stays on topic</span>
          </h2>
          <p className="text-lg text-[rgb(var(--muted-foreground))] mb-12 leading-relaxed">
            Each bot has a defined domain. Off-topic questions are politely refused
            with a helpful suggestion to try the right specialist.
          </p>

          {/* Bot Chips Preview */}
          <div className="flex flex-wrap justify-center gap-3 mb-8">
            <IconChip icon={Dumbbell} botType="gym" size="lg" glow className="group-hover:scale-105 transition-transform duration-300" />
            <IconChip icon={HeartPulse} botType="health" size="lg" glow className="group-hover:scale-105 transition-transform duration-300" />
            <IconChip icon={Code} botType="coding" size="lg" glow className="group-hover:scale-105 transition-transform duration-300" />
          </div>

          {/* Example Interaction */}
          <Card className="bg-[rgb(var(--surface-1))] border-[rgb(var(--border-default))] overflow-hidden">
            <CardContent className="p-6 space-y-4 text-left">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-[rgb(var(--accent-muted))] flex items-center justify-center flex-shrink-0">
                  <MessageSquare className="w-4 h-4 text-[rgb(var(--accent))]" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[rgb(var(--foreground))]">You ask:</p>
                  <p className="text-sm text-[rgb(var(--muted-foreground))] font-mono bg-[rgb(var(--surface-2))] px-3 py-2 rounded-lg">"How do I optimize a React useEffect dependency array?"</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <IconChip icon={Code} botType="coding" size="sm" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-[rgb(var(--foreground))]">Coding Bot answers:</p>
                  <p className="text-sm text-[rgb(var(--muted-foreground))]">
                    "The dependency array should include all values used inside the effect that change over time..."
                  </p>
                </div>
              </div>

              <Separator className="border-[rgb(var(--border-default))]" />

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-[rgb(var(--accent-muted))] flex items-center justify-center flex-shrink-0">
                  <MessageSquare className="w-4 h-4 text-[rgb(var(--accent))]" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[rgb(var(--foreground))]">You ask:</p>
                  <p className="text-sm text-[rgb(var(--muted-foreground))] font-mono bg-[rgb(var(--surface-2))] px-3 py-2 rounded-lg">"What's the best protein powder for muscle gain?"</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <IconChip icon={Code} botType="coding" size="sm" />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-[rgb(var(--destructive))]">Out of scope</span>
                    <XCircle className="w-3.5 h-3.5 text-[rgb(var(--destructive))]" />
                  </div>
                  <p className="text-sm text-[rgb(var(--destructive))]">
                    "I specialize in programming topics. For nutrition questions, try the Gym Bot or Health Bot."
                  </p>
                  <Button variant="ghost" size="sm" className="mt-2 pointer-events-none" tabIndex={-1} aria-hidden="true">
                    <ArrowRight className="w-3.5 h-3.5 mr-1" />
                    Try Gym Bot
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </motion.div>

      {/* Form Panel */}
      <motion.div
        className="flex-1 flex items-center justify-center p-4 sm:p-8 lg:p-12"
        variants={itemVariants}
      >
        <motion.div
          className="w-full max-w-md"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
        >
          {/* Logo for mobile */}
          <div className="lg:hidden text-center mb-8">
            <Logo size="lg" className="mx-auto mb-4" />
          </div>

          <Card className="bg-[rgb(var(--surface-1))] border-[rgb(var(--border-default))] shadow-xl">
            <CardContent className="p-6 lg:p-8 space-y-6">
              <div className="text-center mb-2">
                <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-[rgb(var(--foreground))]">
                  Welcome back
                </h1>
                <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))]">
                  Sign in to access your AI companion conversations
                </p>
              </div>

              {/* API Error Alert */}
              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="flex items-start gap-3 p-4 rounded-xl bg-[rgb(var(--destructive-muted))] border border-[rgb(var(--destructive))/30] text-[rgb(var(--destructive))] text-sm"
                    role="alert"
                    aria-live="assertive"
                  >
                    <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <span className="flex-1 leading-snug">{error}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {/* Email Field */}
                <div>
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative mt-1.5">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--muted-foreground))]" aria-hidden="true" />
                    <Input
                      ref={emailRef}
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={handleEmailChange}
                      onBlur={handleEmailBlur}
                      placeholder="you@example.com"
                      aria-invalid={touched.email && !!fieldErrors.email}
                      aria-describedby={touched.email && fieldErrors.email ? 'email-error' : undefined}
                      className={cn(
                        'pl-10 pr-12',
                        touched.email && fieldErrors.email && 'border-[rgb(var(--destructive))] focus:ring-[rgb(var(--destructive))]',
                        touched.email && !fieldErrors.email && 'border-[rgb(var(--success))] focus:ring-[rgb(var(--success))]'
                      )}
                    />
                    {touched.email && fieldErrors.email ? (
                      <XCircle className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--destructive))]" aria-hidden="true" />
                    ) : touched.email && !fieldErrors.email ? (
                      <CheckCircle2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--success))]" aria-hidden="true" />
                    ) : null}
                  </div>
                  {touched.email && fieldErrors.email && (
                    <motion.p
                      id="email-error"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-1.5 text-xs text-[rgb(var(--destructive))]"
                      role="alert"
                    >
                      {fieldErrors.email}
                    </motion.p>
                  )}
                </div>

                {/* Password Field */}
                <div>
                  <Label htmlFor="password">Password</Label>
                  <div className="relative mt-1.5">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--muted-foreground))]" aria-hidden="true" />
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={handlePasswordChange}
                      onBlur={handlePasswordBlur}
                      placeholder="••••••••"
                      aria-invalid={touched.password && !!fieldErrors.password}
                      aria-describedby={touched.password && fieldErrors.password ? 'password-error' : undefined}
                      className={cn(
                        'pl-10 pr-20',
                        touched.password && fieldErrors.password && 'border-[rgb(var(--destructive))] focus:ring-[rgb(var(--destructive))]',
                        touched.password && !fieldErrors.password && 'border-[rgb(var(--success))] focus:ring-[rgb(var(--success))]'
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center h-10 w-10 sm:h-8 sm:w-8 rounded-lg text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))] hover:bg-[rgb(var(--surface-2))] transition-colors"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    {touched.password && fieldErrors.password ? (
                      <XCircle className="absolute right-12 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--destructive))]" aria-hidden="true" />
                    ) : touched.password && !fieldErrors.password ? (
                      <CheckCircle2 className="absolute right-12 top-1/2 -translate-y-1/2 w-4 h-4 text-[rgb(var(--success))]" aria-hidden="true" />
                    ) : null}
                  </div>
                  {touched.password && fieldErrors.password && (
                    <motion.p
                      id="password-error"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-1.5 text-xs text-[rgb(var(--destructive))]"
                      role="alert"
                    >
                      {fieldErrors.password}
                    </motion.p>
                  )}
                </div>

                {/* Submit Button */}
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 text-sm font-semibold"
                  size="lg"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>
              </form>

              {/* Footer Link */}
              <div className="text-center pt-4 border-t border-[rgb(var(--border-default))]">
                <p className="text-sm text-[rgb(var(--muted-foreground))]">
                  Don't have an account?{' '}
                  <Link
                    to="/signup"
                    className="font-medium text-[rgb(var(--accent))] hover:underline underline-offset-2 transition-colors"
                  >
                    Create one now
                  </Link>
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}