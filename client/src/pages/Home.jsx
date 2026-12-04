import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { botService } from '@/services/botService';
import {
  ArrowRight,
  Sparkles,
  Shield,
  Zap,
  MessageSquare,
  RefreshCw,
  AlertTriangle,
  Layers,
  Dumbbell,
  Code,
  HeartPulse,
  Palette,
  GraduationCap,
  Bot,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { IconChip } from '@/components/ui/IconChip';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageContainer, Section, Container } from '@/components/ui/PageContainer';
import { GradientGlow } from '@/components/ui/GradientGlow';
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
  'default': Bot,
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

const TOPIC_TAGS = {
  'gym-bot': ['Workouts', 'Nutrition', 'Recovery'],
  'gym': ['Workouts', 'Nutrition', 'Recovery'],
  'coding-bot': ['Full-stack', 'Algorithms', 'Architecture'],
  'coding': ['Full-stack', 'Algorithms', 'Architecture'],
  'health-bot': ['Sleep', 'Hydration', 'Stress'],
  'health': ['Sleep', 'Hydration', 'Stress'],
  'creative-bot': ['Writing', 'Ideation', 'Design'],
  'tutor-bot': ['Explain', 'Practice', 'Quiz'],
  'default': ['General', 'Q&A', 'Tasks'],
};

function getBotIconComponent(slug) {
  return BOT_ICON_COMPONENTS[slug?.toLowerCase()] || BOT_ICON_COMPONENTS.default;
}

function getBotType(slug) {
  return BOT_TYPE_MAP[slug?.toLowerCase()] || BOT_TYPE_MAP.default;
}

function getTopicTags(slug) {
  return TOPIC_TAGS[slug?.toLowerCase()] || TOPIC_TAGS.default;
}

export default function Home() {
  const [bots, setBots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchBots = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await botService.getBots();
      const botList = Array.isArray(response)
        ? response
        : response?.data || response?.bots || [];
      setBots(botList);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Unable to load AI agents from the server.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBots();
  }, [fetchBots]);

  const heroVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] },
    },
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.08 },
    },
  };

  return (
    <PageContainer variant="default" maxWidth="7xl">
      {/* Subtle background glow */}
      <GradientGlow intensity="subtle" color="accent" className="pointer-events-none" />
      <GradientGlow position="top-right" color="cyan" size="lg" className="pointer-events-none" />

      {/* Hero Section */}
      <Section spacing="xl">
        <Container>
          <motion.div
            variants={heroVariants}
            initial="hidden"
            animate="visible"
            className="text-center max-w-4xl mx-auto"
          >
            <motion.div
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[rgb(var(--accent-muted))] border border-[rgb(var(--accent))/20] text-[rgb(var(--accent))] text-xs font-semibold tracking-wider uppercase mb-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.4 }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Specialized AI Personas</span>
            </motion.div>

            <motion.h1
              className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold tracking-tight leading-[1.1] text-[rgb(var(--foreground))]"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.5 }}
            >
              Talk with{' '}
              <span className="bg-gradient-to-r from-[rgb(var(--accent))] via-cyan-400 to-emerald-400 bg-clip-text text-transparent">
                Domain Experts
              </span>
            </motion.h1>

            <motion.p
              className="mt-6 text-lg sm:text-xl text-[rgb(var(--muted-foreground))] leading-relaxed max-w-2xl mx-auto"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.5 }}
            >
              Choose a tailored bot with specialized system prompts, topic-guard enforcement,
              and deep domain expertise. From fitness coaching to clean code generation and wellness guidance.
            </motion.p>

            <motion.div
              className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.5 }}
            >
              <Button size="xl" asChild>
                <Link to="/chat/gym-bot" className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5" />
                  <span>Start Chatting</span>
                  <ArrowRight className="w-5 h-5" />
                </Link>
              </Button>
              <Button variant="outline" size="xl" asChild>
                <Link to="/design" className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5" />
                  <span>View Design System</span>
                </Link>
              </Button>
            </motion.div>

            {/* Trust indicators */}
            <motion.div
              className="mt-16 flex flex-wrap items-center justify-center gap-8 text-sm text-[rgb(var(--muted-foreground))]"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.5 }}
            >
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[rgb(var(--accent))]" />
                <span>Topic Guard Enforced</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-[rgb(var(--accent))]" />
                <span>Real-time Streaming</span>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[rgb(var(--accent))]" />
                <span>Specialized Personas</span>
              </div>
            </motion.div>
          </motion.div>
        </Container>
      </Section>

      {/* Bots Grid Section */}
      <Section spacing="lg">
        <Container>
          <div className="mb-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[rgb(var(--accent-muted))] flex items-center justify-center">
                  <Layers className="w-5 h-5 text-[rgb(var(--accent))]" />
                </div>
                <div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[rgb(var(--foreground))]">
                    Available Bots
                  </h2>
                  <p className="text-sm text-[rgb(var(--muted-foreground))]">
                    Select a specialized assistant to start a conversation
                  </p>
                </div>
              </div>
              {!loading && (
                <Badge variant="accent" className="text-sm">
                  {bots.length} Active
                </Badge>
              )}
            </div>
          </div>

          {/* Error State */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-8 p-6 rounded-2xl bg-[rgb(var(--destructive-muted))] border border-[rgb(var(--destructive))/30] max-w-2xl mx-auto"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-[rgb(var(--destructive))/15] flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-5 h-5 text-[rgb(var(--destructive))]" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-[rgb(var(--destructive))]">Connection Error</h3>
                  <p className="mt-1 text-sm text-[rgb(var(--muted-foreground))]">{error}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={fetchBots}
                  >
                    <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                    Retry loading
                  </Button>
                </div>
              </div>
            </motion.div>
          )}

          {/* Loading Skeletons */}
          {loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {[1, 2, 3].map((i) => (
                <Card key={i} className="h-full">
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      <div className="flex items-start justify-between">
                        <Skeleton className="w-14 h-14 rounded-2xl" />
                        <Skeleton className="w-24 h-6 rounded-full" />
                      </div>
                      <Skeleton className="w-3/4 h-6 rounded" />
                      <div className="space-y-2">
                        <Skeleton className="w-full h-4 rounded" />
                        <Skeleton className="w-5/6 h-4 rounded" />
                        <Skeleton className="w-2/3 h-4 rounded" />
                      </div>
                      <div className="flex flex-wrap gap-2 pt-2">
                        <Skeleton className="w-20 h-6 rounded-full" />
                        <Skeleton className="w-24 h-6 rounded-full" />
                        <Skeleton className="w-20 h-6 rounded-full" />
                      </div>
                      <Skeleton className="w-full h-12 rounded-xl mt-6" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </motion.div>
          )}

          {/* Bots Grid */}
          {!loading && !error && bots.length > 0 && (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {bots.map((bot, index) => (
                <BotCard
                  key={bot._id || bot.slug}
                  bot={bot}
                  index={index}
                  variants={cardVariants}
                />
              ))}
            </motion.div>
          )}

          {/* Empty State */}
          {!loading && !error && bots.length === 0 && (
            <EmptyState
              icon={Bot}
              title="No bots available"
              description="No active bots found in the database. Make sure the backend is seeded and running."
              action={
                <Button variant="outline" onClick={fetchBots}>
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                  Retry
                </Button>
              }
            />
          )}
        </Container>
      </Section>

      {/* How Topic Guard Works Section */}
      <Section spacing="xl">
        <Container>
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="text-center max-w-3xl mx-auto mb-16"
          >
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[rgb(var(--accent-muted))] border border-[rgb(var(--accent))/20] text-[rgb(var(--accent))] text-xs font-semibold tracking-wider uppercase mb-6">
              <Shield className="w-3.5 h-3.5" />
              <span>How Topic Guard Works</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[rgb(var(--foreground))]">
              Stay on topic,{' '}
              <span className="text-[rgb(var(--accent))]">automatically</span>
            </h2>
            <p className="mt-4 text-lg text-[rgb(var(--muted-foreground))]">
              Every bot enforces its domain boundaries — off-topic queries are politely refused
              with a helpful suggestion to try the right specialist.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                icon: MessageSquare,
                title: 'You ask a question',
                description: 'Send any message to your chosen bot — fitness, code, health, or creative.',
              },
              {
                step: '02',
                icon: Shield,
                title: 'Topic Guard evaluates',
                description: 'The system prompt checks if your query falls within the bot\'s defined domain.',
              },
              {
                step: '03',
                icon: Sparkles,
                title: 'Answer or polite refusal',
                description: 'In-scope: streaming answer. Out-of-scope: calm refusal with "Try another bot" button.',
              },
            ].map((step, index) => (
              <motion.div
                key={step.step}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-100px' }}
                transition={{ duration: 0.5, delay: index * 0.1, ease: [0.25, 0.46, 0.45, 0.94] }}
                className="relative group"
              >
                <Card className="h-full border-[rgb(var(--border-default))] hover:border-[rgb(var(--accent))/30] transition-colors duration-300">
                  <CardContent className="p-6 sm:p-8 flex flex-col h-full">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-[rgb(var(--accent-muted))] flex items-center justify-center">
                        <step.icon className="w-6 h-6 text-[rgb(var(--accent))]" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-[rgb(var(--accent))] tracking-wider">{step.step}</div>
                        <h3 className="mt-2 text-lg font-bold text-[rgb(var(--foreground))]">{step.title}</h3>
                        <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))] leading-relaxed">{step.description}</p>
                      </div>
                    </div>
                    <div className="mt-6 pt-6 border-t border-[rgb(var(--border-default))]">
                      <div className="flex items-center gap-2 text-xs text-[rgb(var(--muted-foreground))]">
                        <span className="font-mono text-[rgb(var(--accent))]">{step.step}</span>
                        <span>of 3</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Connecting line between cards */}
                {index < 2 && (
                  <div className="hidden md:block absolute top-[50px] right-0 w-full h-0.5 bg-gradient-to-r from-transparent via-[rgb(var(--border-default))] to-transparent" />
                )}
              </motion.div>
            ))}
          </div>
        </Container>
      </Section>

      {/* CTA Section */}
      <Section spacing="xl">
        <Container>
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="relative rounded-3xl p-8 sm:p-12 lg:p-16 text-center overflow-hidden"
          >
            <GradientGlow intensity="medium" color="accent" className="absolute inset-0 rounded-3xl" />
            <div className="relative z-10 max-w-2xl mx-auto">
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[rgb(var(--foreground))]">
                Ready to chat with a specialist?
              </h2>
              <p className="mt-4 text-lg text-[rgb(var(--muted-foreground))]">
                Pick a bot and start your first conversation in seconds.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                <Button size="xl" asChild>
                  <Link to="/chat/gym-bot" className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5" />
                    <span>Try Gym Bot</span>
                    <ArrowRight className="w-5 h-5" />
                  </Link>
                </Button>
                <Button variant="ghost" size="xl" asChild>
                  <Link to="/chat/coding-bot" className="flex items-center gap-2">
                    <span>Try Coding Bot</span>
                    <ArrowRight className="w-5 h-5" />
                  </Link>
                </Button>
              </div>
            </div>
          </motion.div>
        </Container>
      </Section>
    </PageContainer>
  );
}

function BotCard({ bot, index, variants }) {
  const IconComponent = getBotIconComponent(bot.slug);
  const botType = getBotType(bot.slug);
  const topicTags = getTopicTags(bot.slug);

  return (
    <motion.div
      variants={variants}
      initial="hidden"
      animate="visible"
      custom={index}
      whileHover={{ y: -4, boxShadow: '0 20px 40px -12px rgb(0 0 0 / 0.4)' }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className="group"
    >
      <Card className="h-full bg-[rgb(var(--surface-1))] border-[rgb(var(--border-default))] hover:border-[rgb(var(--accent))/30] transition-all duration-300 overflow-hidden relative">
        {/* Subtle accent glow on hover */}
        <motion.div
          className="absolute inset-0 bg-gradient-to-br from-[rgb(var(--accent))/0] via-[rgb(var(--accent))/0] to-[rgb(var(--accent))/5] opacity-0 group-hover:opacity-100"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        />

        <CardContent className="relative p-6 flex flex-col h-full">
          {/* Header: Icon Chip + Category Badge */}
          <div className="flex items-start justify-between mb-4">
            <IconChip
              icon={IconComponent}
              botType={botType}
              size="lg"
              glow
              className="group-hover:scale-105 transition-transform duration-300"
            />
            <Badge variant="outline" className="text-xs">
              {bot.category || 'General'}
            </Badge>
          </div>

          {/* Title & Description */}
          <h3 className="text-lg font-bold text-[rgb(var(--foreground))] group-hover:text-[rgb(var(--accent))] transition-colors">
            {bot.name}
          </h3>
          <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))] line-clamp-3 leading-relaxed flex-1">
            {bot.description || 'Custom conversational AI agent tuned with specialized domain instructions.'}
          </p>

          {/* Topic Tags */}
          <div className="mt-4 flex flex-wrap gap-2">
            {topicTags.slice(0, 3).map((tag, i) => (
              <Badge key={tag} variant="secondary" className="text-[11px] px-2 py-1">
                {tag}
              </Badge>
            ))}
          </div>

          {/* Action Footer */}
          <div className="mt-6 pt-4 border-t border-[rgb(var(--border-default))]">
            <Button
              variant="default"
              className="w-full group-hover:bg-[rgb(var(--accent))]/90 transition-colors"
              asChild
            >
              <Link
                to={`/chat/${bot.slug}`}
                className="flex items-center justify-center gap-2"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Start chat</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}