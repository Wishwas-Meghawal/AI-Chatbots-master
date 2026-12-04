import { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import { motion } from 'framer-motion';
import api from '@/services/api';
import {
  Users,
  MessageSquare,
  MessagesSquare,
  ShieldAlert,
  Bot,
  CheckCircle2,
  XCircle,
  Edit3,
  Save,
  RotateCcw,
  TrendingUp,
  AlertCircle,
  Loader2,
  Power,
  Sparkles,
  Settings,
  BarChart2,
  LineChart,
  Tag,
  ChevronDown,
  ChevronUp,
  X,
  Plus,
  Search,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
  LineChart as RechartsLineChart,
  Line,
  AreaChart,
  Area,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TableCaption } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconChip } from '@/components/ui/IconChip';
import { toast } from 'sonner';
import { Dumbbell, Code, HeartPulse, Palette, GraduationCap, Bot as BotIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const BOT_ICON_COMPONENTS = {
  'gym-bot': Dumbbell,
  'gym': Dumbbell,
  'coding-bot': Code,
  'coding': Code,
  'health-bot': HeartPulse,
  'health': HeartPulse,
  'creative-bot': Palette,
  'tutor-bot': GraduationCap,
  'default': BotIcon,
};

const BOT_TYPE_MAP = {
  'gym-bot': 'gym',
  'gym': 'gym',
  'coding-bot': 'coding',
  'coding': 'coding',
  'health-bot': 'health',
  'health': 'health',
  'creative-bot': 'creative',
  'tutor-bot': 'tutor',
  'default': 'default',
};

function getBotIconComponent(slug) {
  return BOT_ICON_COMPONENTS[slug?.toLowerCase()] || BOT_ICON_COMPONENTS.default;
}

function getBotType(slug) {
  return BOT_TYPE_MAP[slug?.toLowerCase()] || BOT_TYPE_MAP.default;
}

function StatCard({ label, value, icon: Icon, trend, trendLabel, color = 'accent', delay = 0 }) {
  const colorMap = {
    accent: 'bg-[rgb(var(--accent))/10] text-[rgb(var(--accent))] border-[rgb(var(--accent))/20]',
    blue: 'bg-blue-500/10 text-blue-500 border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-400',
    green: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400',
    amber: 'bg-amber-500/10 text-amber-500 border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400',
    violet: 'bg-violet-500/10 text-violet-500 border-violet-500/20 dark:bg-violet-500/10 dark:text-violet-400',
  };

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4, delay, ease: [0.25, 0.46, 0.45, 0.94] } },
  };

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="group">
      <Card className="h-full bg-[rgb(var(--surface-1))] border-[rgb(var(--border-default))] hover:border-[rgb(var(--border-strong))] transition-colors">
        <CardContent className="p-6 flex flex-col h-full">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))]">
              <span>{label}</span>
            </div>
            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', colorMap[color])}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex-1 flex flex-col justify-between">
            <motion.div
              initial={false}
              animate={{ opacity: 1 }}
              className="text-3xl sm:text-4xl font-extrabold tabular-nums text-[rgb(var(--foreground))]"
            >
              {typeof value === 'number' ? value.toLocaleString() : value}
            </motion.div>
            {trend !== undefined && (
              <div className="flex items-center gap-1.5 text-xs mt-2">
                <span className={cn('font-semibold', trend >= 0 ? 'text-[rgb(var(--success))]' : 'text-[rgb(var(--destructive))]')}>
                  {trend >= 0 ? '+' : ''}{trend}%
                </span>
                <span className="text-[rgb(var(--muted-foreground))]">{trendLabel}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function ChartCard({ title, description, icon: Icon, children, className }) {
  return (
    <Card className={cn('bg-[rgb(var(--surface-1))] border-[rgb(var(--border-default))] overflow-hidden', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[rgb(var(--accent))/10] flex items-center justify-center">
                <Icon className="w-4 h-4 text-[rgb(var(--accent))]" />
              </div>
              <div>
                <CardTitle className="text-base font-bold text-[rgb(var(--foreground))]">{title}</CardTitle>
                <CardDescription className="text-xs text-[rgb(var(--muted-foreground))]">{description}</CardDescription>
              </div>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">{children}</CardContent>
    </Card>
  );
}

function ThemedTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  const item = payload[0];
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-[rgb(var(--surface-2))] border border-[rgb(var(--border-default))] rounded-xl p-3 shadow-lg text-xs"
    >
      <p className="font-medium text-[rgb(var(--foreground))] mb-1">{label}</p>
      {payload.map((entry, index) => (
        <p key={index} className="flex items-center gap-2 text-[rgb(var(--muted-foreground))]">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="font-medium text-[rgb(var(--foreground))]">{entry.name}: </span>
          <span>{(entry.value || 0).toLocaleString()}</span>
        </p>
      ))}
    </motion.div>
  );
}

function ThemedLegend({ payload }) {
  return (
    <div className="flex flex-wrap gap-4 mt-2">
      {payload.map((entry, index) => (
        <div key={index} className="flex items-center gap-1.5 text-xs text-[rgb(var(--muted-foreground))]">
          <span className="w-2.5 h-2.5 rounded" style={{ backgroundColor: entry.color }} />
          <span className="font-medium text-[rgb(var(--foreground))]">{entry.name}</span>
        </div>
      ))}
    </div>
  );
}

function MessagesPerBotChart({ data }) {
  if (!data?.length) {
    return (
      <EmptyState
        icon={BarChart2}
        title="No data available"
        description="Bot message statistics will appear here once conversations start."
        variant="subtle"
        className="h-64"
      />
    );
  }

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border-default))" opacity={0.3} vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: 'rgb(var(--muted-foreground))', fontFamily: 'var(--font-sans)' }}
            axisLine={{ stroke: 'rgb(var(--border-default))' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: 'rgb(var(--muted-foreground))', fontFamily: 'var(--font-sans)' }}
            axisLine={false}
            tickLine={false}
            splitNumber={4}
          />
          <Tooltip content={<ThemedTooltip />} />
          <Legend wrapperStyle={{ paddingTop: '8px' }}>
            <ThemedLegend />
          </Legend>
          <Bar
            dataKey="Answered"
            fill="rgb(var(--accent))"
            radius={[4, 4, 0, 0]}
            maxBarWidth={40}
            name="Answered"
          />
          <Bar
            dataKey="Refused"
            fill="rgb(var(--warning))"
            radius={[4, 4, 0, 0]}
            maxBarWidth={40}
            name="Refused"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function Activity7DaysChart({ data }) {
  if (!data?.length) {
    return (
      <EmptyState
        icon={LineChart}
        title="No activity data"
        description="7-day activity will appear here once there are messages."
        variant="subtle"
        className="h-64"
      />
    );
  }

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="activityGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="rgb(var(--accent))" stopOpacity={0.3} />
              <stop offset="95%" stopColor="rgb(var(--accent))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border-default))" opacity={0.3} vertical={false} />
          <XAxis
            dataKey="day"
            tick={{ fontSize: 11, fill: 'rgb(var(--muted-foreground))', fontFamily: 'var(--font-sans)' }}
            axisLine={{ stroke: 'rgb(var(--border-default))' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: 'rgb(var(--muted-foreground))', fontFamily: 'var(--font-sans)' }}
            axisLine={false}
            tickLine={false}
            splitNumber={4}
          />
          <Tooltip content={<ThemedTooltip />} />
          <Area
            type="monotone"
            dataKey="Messages"
            stroke="rgb(var(--accent))"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#activityGradient)"
            name="Messages"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function RefusalsPerBotChart({ data }) {
  if (!data?.length) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="No refusal data"
        description="Refusal statistics will appear here once the Topic Guard triggers."
        variant="subtle"
        className="h-64"
      />
    );
  }

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--border-default))" opacity={0.3} horizontal={false} />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fontSize: 11, fill: 'rgb(var(--muted-foreground))', fontFamily: 'var(--font-sans)' }}
            axisLine={{ stroke: 'rgb(var(--border-default))' }}
            tickLine={false}
            width={100}
          />
          <XAxis
            tick={{ fontSize: 11, fill: 'rgb(var(--muted-foreground))', fontFamily: 'var(--font-sans)' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<ThemedTooltip />} />
          <Legend wrapperStyle={{ paddingTop: '8px' }}>
            <ThemedLegend />
          </Legend>
          <Bar
            dataKey="Answered"
            fill="rgb(var(--success))"
            radius={[0, 4, 4, 0]}
            name="Answered"
          />
          <Bar
            dataKey="Refused"
            fill="rgb(var(--warning))"
            radius={[0, 4, 4, 0]}
            name="Refused"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function CountUpNumber({ value, duration = 1000, delay = 0 }) {
  const [displayValue, setDisplayValue] = useState(0);
  const prefersReducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayValue(value);
      return;
    }

    const startTime = Date.now() + delay;
    const animate = () => {
      const elapsed = Date.now() - startTime;
      if (elapsed < 0) {
        requestAnimationFrame(animate);
        return;
      }
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.floor(eased * value));
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    const raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [value, duration, delay, prefersReducedMotion]);

  return <span className="tabular-nums">{displayValue.toLocaleString()}</span>;
}

function AdminStatCard({ label, value, icon: Icon, trend, trendLabel, color = 'accent', delay = 0 }) {
  const colorMap = {
    accent: 'bg-[rgb(var(--accent))/10] text-[rgb(var(--accent))] border-[rgb(var(--accent))/20]',
    blue: 'bg-blue-500/10 text-blue-500 border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-400',
    green: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400',
    amber: 'bg-amber-500/10 text-amber-500 border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400',
    violet: 'bg-violet-500/10 text-violet-500 border-violet-500/20 dark:bg-violet-500/10 dark:text-violet-400',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      <Card className="h-full bg-[rgb(var(--surface-1))] border-[rgb(var(--border-default))] hover:border-[rgb(var(--border-strong))] transition-colors">
        <CardContent className="p-6 flex flex-col h-full">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))]">
              <span>{label}</span>
            </div>
            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', colorMap[color])}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4 flex-1 flex flex-col justify-between">
            <CountUpNumber value={value} duration={1200} delay={delay + 200} />
            {trend !== undefined && (
              <div className="flex items-center gap-1.5 text-xs mt-2">
                <span className={cn('font-semibold', trend >= 0 ? 'text-[rgb(var(--success))]' : 'text-[rgb(var(--destructive))]')}>
                  {trend >= 0 ? '+' : ''}{trend}%
                </span>
                <span className="text-[rgb(var(--muted-foreground))]">{trendLabel}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function AdminShell({ children, activeTab, onTabChange }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart2 },
    { id: 'bots', label: 'Bots', icon: Bot },
  ];

  return (
    <div className="flex h-[calc(100dvh-4rem)] bg-[rgb(var(--background))]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 flex-col bg-[rgb(var(--surface-1))] border-r border-[rgb(var(--border-default))]">
        <div className="p-4 border-b border-[rgb(var(--border-default))]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[rgb(var(--accent))/10] flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-[rgb(var(--accent))]" aria-hidden="true" />
            </div>
            <span className="font-bold text-[rgb(var(--foreground))]">Admin</span>
          </div>
        </div>
        <nav aria-label="Admin sections" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {tabs.map((tab) => (
            <Button
              key={tab.id}
              variant={activeTab === tab.id ? 'default' : 'ghost'}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              className="w-full justify-start gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all"
              onClick={() => onTabChange(tab.id)}
            >
              <tab.icon className="w-4 h-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </Button>
          ))}
        </nav>
        <div className="p-4 border-t border-[rgb(var(--border-default))] text-center text-xs text-[rgb(var(--muted-foreground))]">
          Admin Panel v1.0
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="lg:hidden fixed top-16 left-0 right-0 z-40 bg-[rgb(var(--surface-1))/95] backdrop-blur-md border-b border-[rgb(var(--border-default))]">
        <div className="flex items-center justify-between px-4 py-2">
          <h2 className="font-bold text-[rgb(var(--foreground))]">Administration</h2>
          <Button
            variant="ghost"
            size="icon"
            className="min-h-[44px] min-w-[44px]"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open admin navigation"
            aria-expanded={mobileMenuOpen}
          >
            <Settings className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 lg:ml-0 overflow-y-auto pt-16 lg:pt-0">
        <div className="p-4 lg:p-8 animate-in fade-in duration-300">
          {children}
        </div>
      </div>

      {/* Mobile Sheet */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="right" className="w-[86vw] max-w-xs p-0">
          <SheetHeader className="px-4 py-3 border-b border-[rgb(var(--border-default))]">
            <SheetTitle className="text-base">Navigation</SheetTitle>
          </SheetHeader>
          <nav aria-label="Admin sections" className="p-3 space-y-1">
            {tabs.map((tab) => (
              <Button
                key={tab.id}
                variant={activeTab === tab.id ? 'default' : 'ghost'}
                aria-current={activeTab === tab.id ? 'page' : undefined}
                className="w-full min-h-[44px] justify-start gap-3 px-3 py-2.5 rounded-xl text-sm font-medium"
                onClick={() => { onTabChange(tab.id); setMobileMenuOpen(false); }}
              >
                <tab.icon className="w-4 h-4" aria-hidden="true" />
                <span>{tab.label}</span>
              </Button>
            ))}
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function OverviewTab({ stats, isLoading, onRefresh }) {
  const botChartData = useMemo(() => (stats?.bots || []).map((b) => ({
    name: b.name?.replace(' & Fitness Coach', '').replace(' Expert', '').replace(' & Wellness Advisor', '') || b.slug,
    Messages: b.totalMessages || 0,
    Refused: b.refusedCount || 0,
    Answered: b.answeredCount || 0,
  })), [stats?.bots]);

  const activity7DaysData = useMemo(() => (stats?.messagesInLast7Days || []).map((d) => ({
    day: d.day,
    Messages: d.count,
  })), [stats?.messagesInLast7Days]);

  const refusalsChartData = useMemo(() => (stats?.bots || []).map((b) => ({
    name: b.name?.replace(' & Fitness Coach', '').replace(' Expert', '').replace(' & Wellness Advisor', '') || b.slug,
    Answered: b.answeredCount || 0,
    Refused: b.refusedCount || 0,
  })).filter(b => b.Answered > 0 || b.Refused > 0), [stats?.bots]);

  if (isLoading) {
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  if (!stats) {
    return (
      <EmptyState
        icon={BarChart2}
        title="No analytics data"
        description="Unable to load platform statistics. Please check your admin privileges."
        action={<Button variant="outline" onClick={onRefresh}><RotateCcw className="w-3.5 h-3.5 mr-1.5" />Retry</Button>}
      />
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-[rgb(var(--accent))/10] flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-[rgb(var(--accent))]" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[rgb(var(--foreground))] tracking-tight">
              Platform Overview
            </h1>
          </div>
          <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
            Real-time analytics, engagement metrics, and platform health.
          </p>
        </div>
        <Button variant="outline" onClick={onRefresh} disabled={isLoading} className="whitespace-nowrap">
          <RotateCcw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <AdminStatCard
          label="Total Users"
          value={stats.totalUsers ?? 0}
          icon={Users}
          trend={stats.usersTrend}
          trendLabel="vs last month"
          color="blue"
          delay={0}
        />
        <AdminStatCard
          label="Conversations"
          value={stats.totalConversations ?? 0}
          icon={MessageSquare}
          trend={stats.conversationsTrend}
          trendLabel="vs last month"
          color="violet"
          delay={0.05}
        />
        <AdminStatCard
          label="Total Messages"
          value={stats.totalMessages ?? 0}
          icon={MessagesSquare}
          trend={stats.messagesTrend}
          trendLabel="vs last month"
          color="green"
          delay={0.1}
        />
        <AdminStatCard
          label="Topic Refusals"
          value={stats.totalRefused ?? 0}
          icon={ShieldAlert}
          trend={stats.refusalsTrend}
          trendLabel="vs last month"
          color="amber"
          delay={0.15}
        />
        <AdminStatCard
          label="Avg Rating"
          value={stats.averageRating?.toFixed(1) ?? '0.0'}
          icon={Bot}
          trend={stats.ratingTrend}
          trendLabel="vs last month"
          color="accent"
          delay={0.2}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          title="Messages per Bot"
          description="Comparison of answered vs refused messages"
          icon={BarChart2}
        >
          <MessagesPerBotChart data={botChartData} />
        </ChartCard>
        <ChartCard
          title="Refusals vs Answered"
          description="Stacked view of Topic Guard effectiveness per bot"
          icon={ShieldAlert}
        >
          <RefusalsPerBotChart data={refusalsChartData} />
        </ChartCard>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 gap-6">
        <ChartCard
          title="Activity in Last 7 Days"
          description="Daily chat volume trend"
          icon={LineChart}
        >
          <Activity7DaysChart data={activity7DaysData} />
        </ChartCard>
      </div>
    </div>
  );
}

function BotsTab({ onRefresh }) {
  const [bots, setBots] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedBot, setSelectedBot] = useState(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    systemPrompt: '',
    refusalMessage: '',
    suggestedQuestions: [],
    allowedTopics: [],
    isActive: true,
  });
  const [formErrors, setFormErrors] = useState({});

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [statsRes, botsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/bots'),
      ]);
      setStats(statsRes.data?.data);
      setBots(botsRes.data?.data || []);
    } catch (err) {
      toast.error('Failed to load bots', { description: err.response?.data?.message || 'Please check your connection.' });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openEditSheet = (bot) => {
    const botStat = stats?.bots?.find(b => b.botId === bot._id || b.id === bot._id);
    setSelectedBot(bot);
    setFormData({
      name: bot.name || '',
      slug: bot.slug || '',
      description: bot.description || '',
      systemPrompt: bot.systemPrompt || '',
      refusalMessage: bot.refusalMessage || '',
      suggestedQuestions: bot.suggestedQuestions || [],
      allowedTopics: bot.allowedTopics || [],
      isActive: bot.isActive !== undefined ? bot.isActive : true,
    });
    setFormErrors({});
    setSheetOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selectedBot) return;
    setIsSaving(true);
    try {
      const res = await api.patch(`/admin/bots/${selectedBot._id}`, formData);
      const updated = res.data?.data;
      setBots(prev => prev.map(b => b._id === updated._id ? updated : b));
      setSelectedBot(updated);
      toast.success('Bot updated', { description: `"${updated.name}" saved successfully.` });
      setSheetOpen(false);
      fetchData();
    } catch (err) {
      toast.error('Save failed', { description: err.response?.data?.message || 'Could not update bot.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (bot) => {
    const newStatus = !bot.isActive;
    const confirmMsg = newStatus ? `Enable "${bot.name}"?` : `Disable "${bot.name}"? This will prevent new conversations.`;
    if (!confirm(confirmMsg)) return;
    try {
      const res = await api.patch(`/admin/bots/${bot._id}`, { isActive: newStatus });
      const updated = res.data?.data;
      setBots(prev => prev.map(b => b._id === updated._id ? updated : b));
      if (selectedBot?._id === updated._id) setSelectedBot(updated);
      toast.success(newStatus ? 'Bot enabled' : 'Bot disabled', { description: `"${updated.name}" is now ${newStatus ? 'active' : 'disabled'}.` });
    } catch (err) {
      toast.error('Failed to toggle', { description: err.response?.data?.message });
    }
  };

  const botColumns = [
    { key: 'persona', header: 'Bot Persona', width: '30%' },
    { key: 'status', header: 'Status', width: '15%' },
    { key: 'conversations', header: 'Conversations', width: '15%' },
    { key: 'messages', header: 'Messages', width: '15%' },
    { key: 'refusals', header: 'Refusals', width: '10%' },
    { key: 'rating', header: 'Avg Rating', width: '10%' },
    { key: 'actions', header: 'Actions', width: '10%' },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-[rgb(var(--accent))/10] flex items-center justify-center">
              <Bot className="w-5 h-5 text-[rgb(var(--accent))]" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[rgb(var(--foreground))] tracking-tight">
              Bot Management
            </h1>
          </div>
          <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">
            Configure bot personas, system prompts, and availability.
          </p>
        </div>
        <Button variant="outline" onClick={fetchData} disabled={isLoading}>
          <RotateCcw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Card className="bg-[rgb(var(--surface-1))] border-[rgb(var(--border-default))]">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    {botColumns.map(col => <TableHead key={col.key} style={{ width: col.width }}>{col.header}</TableHead>)}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[1, 2, 3].map(i => (
                    <TableRow key={i}>
                      <TableCell className="p-4"><Skeleton className="h-10 w-10 rounded-xl" /><Skeleton className="mt-2 h-4 w-32" /><Skeleton className="h-3 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 rounded-xl" /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>
      ) : bots.length === 0 ? (
        <EmptyState
          icon={Bot}
          title="No bots configured"
          description="Create bots from the admin API or database seeding."
          action={<Button onClick={fetchData}><RotateCcw className="w-3.5 h-3.5 mr-1.5" />Retry</Button>}
        />
      ) : (
        <>
          {/* Mobile Bot Cards (< 768px) */}
          <div className="space-y-3 md:hidden">
            {bots.map((bot) => {
              const botStat = stats?.bots?.find(b => b.botId === bot._id || b.id === bot._id);
              const IconComponent = getBotIconComponent(bot.slug);
              const botType = getBotType(bot.slug);
              return (
                <Card key={bot._id} className="bg-[rgb(var(--surface-1))] border-[rgb(var(--border-default))]">
                  <CardContent className="p-4 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center space-x-3 min-w-0">
                        <IconChip icon={IconComponent} botType={botType} size="default" glow />
                        <div className="min-w-0">
                          <div className="font-semibold text-[rgb(var(--foreground))] truncate">{bot.name}</div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1 text-xs text-[rgb(var(--muted-foreground))]">
                            <Badge variant="outline" className="text-xs">/{bot.slug}</Badge>
                            <Badge variant="secondary" className="text-xs">{bot.category || 'General'}</Badge>
                          </div>
                        </div>
                      </div>
                      <Switch
                        checked={bot.isActive}
                        onCheckedChange={() => handleToggleActive(bot)}
                        disabled={isSaving}
                        aria-label={bot.isActive ? `Disable ${bot.name}` : `Enable ${bot.name}`}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs border-t border-[rgb(var(--border-subtle))] pt-3">
                      <div>
                        <span className="text-[rgb(var(--muted-foreground))]">Conversations</span>
                        <p className="font-semibold text-sm text-[rgb(var(--foreground))]">{botStat?.totalConversations ?? 0}</p>
                      </div>
                      <div>
                        <span className="text-[rgb(var(--muted-foreground))]">Messages</span>
                        <p className="font-semibold text-sm text-[rgb(var(--foreground))]">{botStat?.totalMessages ?? 0}</p>
                      </div>
                      <div>
                        <span className="text-[rgb(var(--muted-foreground))]">Refusals</span>
                        <p className={cn('font-semibold text-sm', (botStat?.refusedCount ?? 0) > 0 ? 'text-[rgb(var(--warning))]' : 'text-[rgb(var(--muted-foreground))]')}>
                          {botStat?.refusedCount ?? 0}
                        </p>
                      </div>
                      <div>
                        <span className="text-[rgb(var(--muted-foreground))]">Avg Rating</span>
                        <p className="font-semibold text-sm text-[rgb(var(--foreground))]">{botStat?.averageRating?.toFixed(1) ?? '0.0'}</p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => openEditSheet(bot)}
                      disabled={isSaving}
                      className="w-full min-h-[44px]"
                    >
                      <Edit3 className="w-4 h-4 mr-1.5" />
                      Edit Bot
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Desktop/Tablet Bot Table (>= 768px) */}
          <Card className="hidden md:block bg-[rgb(var(--surface-1))] border-[rgb(var(--border-default))] overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-[rgb(var(--border-default))] bg-[rgb(var(--surface-2))/50]">
                    {botColumns.map(col => (
                      <TableHead key={col.key} style={{ width: col.width }} className="text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))] py-3 px-4">
                        {col.header}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bots.map((bot) => {
                    const botStat = stats?.bots?.find(b => b.botId === bot._id || b.id === bot._id);
                    const IconComponent = getBotIconComponent(bot.slug);
                    const botType = getBotType(bot.slug);
                    return (
                      <TableRow key={bot._id} className="border-b border-[rgb(var(--border-subtle))] hover:bg-[rgb(var(--surface-2))/50] transition-colors">
                        <TableCell className="py-4 px-4">
                          <div className="flex items-center space-x-3">
                            <IconChip icon={IconComponent} botType={botType} size="default" glow />
                            <div className="min-w-0">
                              <div className="font-semibold text-[rgb(var(--foreground))] truncate">{bot.name}</div>
                              <div className="flex items-center gap-2 text-xs text-[rgb(var(--muted-foreground))]">
                                <Badge variant="outline" className="text-xs">/{bot.slug}</Badge>
                                <Badge variant="secondary" className="text-xs">{bot.category || 'General'}</Badge>
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-4 px-4">
                          <Switch
                            checked={bot.isActive}
                            onCheckedChange={() => handleToggleActive(bot)}
                            disabled={isSaving}
                            aria-label={bot.isActive ? `Disable ${bot.name}` : `Enable ${bot.name}`}
                          />
                        </TableCell>
                        <TableCell className="py-4 px-4 font-medium text-[rgb(var(--foreground))]">
                          {botStat?.totalConversations ?? 0}
                        </TableCell>
                        <TableCell className="py-4 px-4 font-medium text-[rgb(var(--foreground))]">
                          {botStat?.totalMessages ?? 0}
                        </TableCell>
                        <TableCell className="py-4 px-4">
                          <span className={cn('font-semibold', (botStat?.refusedCount ?? 0) > 0 ? 'text-[rgb(var(--warning))]' : 'text-[rgb(var(--muted-foreground))]')}>
                            {botStat?.refusedCount ?? 0}
                          </span>
                        </TableCell>
                        <TableCell className="py-4 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[rgb(var(--foreground))]">{botStat?.averageRating?.toFixed(1) ?? '0.0'}</span>
                            {(botStat?.ratings?.totalRated ?? 0) > 0 && (
                              <span className="text-xs text-[rgb(var(--muted-foreground))]">
                                ({botStat.ratings.up} 👍 / {botStat.ratings.down} 👎)
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="py-4 px-4 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditSheet(bot)}
                            disabled={isSaving}
                            className="h-8 px-3"
                          >
                            <Edit3 className="w-3.5 h-3.5 mr-1.5" />
                            Edit
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </Card>
        </>
      )}

      {/* Edit Bot Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-3xl p-0 flex flex-col">
          <SheetHeader className="px-6 py-4 border-b border-[rgb(var(--border-default))]">
            <SheetTitle className="text-lg">Edit Bot: {selectedBot?.name}</SheetTitle>
            <SheetDescription>Modify bot configuration, prompts, and settings.</SheetDescription>
          </SheetHeader>
          <form onSubmit={handleSave} className="flex-1 p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] space-y-6 max-h-[calc(100dvh-6rem)] overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Display Name</Label>
                <Input id="name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="mt-1.5" required />
                {formErrors.name && <p className="mt-1 text-xs text-[rgb(var(--destructive))]">{formErrors.name}</p>}
              </div>
              <div>
                <Label htmlFor="slug">Slug (URL)</Label>
                <Input id="slug" value={formData.slug} onChange={e => setFormData({...formData, slug: e.target.value})} className="mt-1.5 font-mono text-sm" disabled />
              </div>
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Input id="description" placeholder="Short tagline shown on home page card..." value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="mt-1.5" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label htmlFor="systemPrompt">System Prompt (AI Persona Context)</Label>
                <span className="text-[10px] text-[rgb(var(--muted-foreground))] font-mono">{formData.systemPrompt.length} characters</span>
              </div>
              <Textarea
                id="systemPrompt"
                value={formData.systemPrompt}
                onChange={e => setFormData({...formData, systemPrompt: e.target.value})}
                rows={8}
                className="font-mono text-xs sm:text-sm"
                placeholder="Define the bot's tone, rules, boundaries, and expertise..."
                required
              />
              <p className="mt-1 text-xs text-[rgb(var(--muted-foreground))]">Loaded directly by the AI provider to define the bot's behavior.</p>
            </div>
            <div>
              <Label htmlFor="refusalMessage">Refusal Message (Topic Guard)</Label>
              <Textarea
                id="refusalMessage"
                value={formData.refusalMessage}
                onChange={e => setFormData({...formData, refusalMessage: e.target.value})}
                rows={2}
                className="mt-1.5"
                placeholder="Message displayed when queries fall outside allowed scope..."
              />
            </div>
            <div>
              <Label>Suggested Questions (one per line)</Label>
              <Textarea
                value={formData.suggestedQuestions.join('\n')}
                onChange={e => setFormData({...formData, suggestedQuestions: e.target.value.split('\n').filter(q => q.trim())})}
                rows={4}
                className="mt-1.5 font-mono text-xs"
                placeholder="Can you design a 4-day workout split?\nHow much protein for muscle gain?"
              />
            </div>
            <div>
              <Label>Allowed Topics (comma-separated)</Label>
              <Input
                value={formData.allowedTopics.join(', ')}
                onChange={e => setFormData({...formData, allowedTopics: e.target.value.split(',').map(t => t.trim()).filter(Boolean)})}
                className="mt-1.5"
                placeholder="workouts, nutrition, recovery"
              />
            </div>
            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-4 border-t border-[rgb(var(--border-default))]">
              <Button type="button" variant="outline" className="min-h-[44px] sm:min-h-0" onClick={() => { setFormData({...formData, isActive: !formData.isActive }); }}>
                {formData.isActive ? 'Set Inactive' : 'Set Active'}
              </Button>
              <Button type="button" variant="ghost" className="min-h-[44px] sm:min-h-0" onClick={() => setSheetOpen(false)}>Cancel</Button>
              <Button type="submit" className="min-h-[44px] sm:min-h-0" disabled={isSaving}>
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <> <Save className="w-4 h-4 mr-2" /> Save Changes </>}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function AdminContent() {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = useCallback(async () => {
    setIsLoadingStats(true);
    setError(null);
    try {
      const res = await api.get('/admin/stats');
      setStats(res.data?.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load statistics');
    } finally {
      setIsLoadingStats(false);
    }
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  return (
    <AdminShell activeTab={activeTab} onTabChange={setActiveTab}>
      {activeTab === 'overview' && (
        <OverviewTab stats={stats} isLoading={isLoadingStats} onRefresh={fetchStats} />
      )}
      {activeTab === 'bots' && (
        <BotsTab onRefresh={fetchStats} />
      )}
      {error && (
        <motion.div className="fixed top-20 right-4 z-50" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }}>
          <div className="bg-[rgb(var(--destructive-muted))] border border-[rgb(var(--destructive))/30] text-[rgb(var(--destructive))] p-4 rounded-xl shadow-lg max-w-sm">
            <p className="font-medium">{error}</p>
            <Button variant="ghost" size="sm" className="mt-2" onClick={() => setError(null)}>Dismiss</Button>
          </div>
        </motion.div>
      )}
    </AdminShell>
  );
}

export default function Admin() {
  return (
    <Suspense fallback={
      <div className="flex h-[calc(100dvh-4rem)] items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="w-10 h-10 text-[rgb(var(--accent))] animate-spin mx-auto" />
          <p className="text-sm font-medium text-[rgb(var(--muted-foreground))]">Loading Admin Panel...</p>
        </div>
      </div>
    }>
      <AdminContent />
    </Suspense>
  );
}