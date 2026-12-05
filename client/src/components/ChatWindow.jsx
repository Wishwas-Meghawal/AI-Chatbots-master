import { useRef, useEffect, useMemo, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import MessageBubble from './MessageBubble';
import TypingDots from './TypingDots';
import ChatInput from './ChatInput';
import { ScrollToBottom } from '@/components/ui/ScrollToBottom';
import { getBotTopicHint, getBotSuggestedQuestions } from '@/utils/constants';
import {
  Menu,
  AlertCircle,
  RotateCcw,
  Radio,
  HelpCircle,
  Clock,
  Bot,
  Dumbbell,
  Code,
  HeartPulse,
  Palette,
  GraduationCap,
  MessageSquare,
  Shield,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { IconChip } from '@/components/ui/IconChip';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyStateWithChips } from '@/components/ui/EmptyState';
import { cn } from '@/lib/utils';

const BOT_ICON_MAP = {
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

function getBotIconComponent(slug) {
  return BOT_ICON_MAP[slug?.toLowerCase()] || BOT_ICON_MAP.default;
}

function getBotType(slug) {
  return BOT_TYPE_MAP[slug?.toLowerCase()] || BOT_TYPE_MAP.default;
}

export default function ChatWindow({
  bot,
  botSlug,
  messages = [],
  isLoadingMessages = false,
  isTyping = false,
  isGenerating = false,
  chatError = null,
  onSendMessage,
  onStopGenerating,
  onRateMessage,
  onRetry,
  onToggleSidebar,
  isConnected = false,
}) {
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [userScrolledUp, setUserScrolledUp] = useState(false);
  const userScrolledUpRef = useRef(false);
  const isNearBottomRef = useRef(true);
  const prevGeneratingRef = useRef(isGenerating);
  const [srAnnouncement, setSrAnnouncement] = useState('');

  const botName = bot?.name || (botSlug ? botSlug.replace(/-/g, ' ').toUpperCase() : 'AI Assistant');
  const topicHint = getBotTopicHint(botSlug);
  const suggestedQuestions = getBotSuggestedQuestions(botSlug, bot?.suggestedQuestions);
  const IconComponent = getBotIconComponent(botSlug);
  const botType = getBotType(botSlug);

  const isEmpty = messages.length === 0;

  const isLastMessageStreaming = useMemo(() => {
    const lastMsg = messages[messages.length - 1];
    return lastMsg?.isStreaming === true;
  }, [messages]);

  const scrollToBottom = useCallback((smooth = true) => {
  const el = messagesContainerRef.current;
  if (!el) return;
  el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
}, []);
    setUserScrolledUp(false);
    setShowScrollButton(false);
    isNearBottomRef.current = true;
  }, []);

  const handleScroll = useCallback(() => {
    if (!messagesContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
    const threshold = 100; // px from bottom
    const isNearBottom = scrollHeight - scrollTop - clientHeight < threshold;
    isNearBottomRef.current = isNearBottom;

    if (!isNearBottom && !userScrolledUpRef.current) {
      userScrolledUpRef.current = true;
      setUserScrolledUp(true);
      setShowScrollButton(true);
    } else if (isNearBottom && userScrolledUpRef.current) {
      userScrolledUpRef.current = false;
      setUserScrolledUp(false);
      setShowScrollButton(false);
    }
  }, []);

  // Announce generation lifecycle once to screen readers instead of per-token streaming
  useEffect(() => {
    if (isGenerating && !prevGeneratingRef.current) {
      setSrAnnouncement(`${botName} is generating a response.`);
    } else if (!isGenerating && prevGeneratingRef.current) {
      setSrAnnouncement('Response complete.');
    }
    prevGeneratingRef.current = isGenerating;
  }, [isGenerating, botName]);

  // Auto-scroll logic: only scroll if user hasn't scrolled up, or if new message arrives while at bottom
  useEffect(() => {
    
    if (!userScrolledUpRef.current || isLastMessageStreaming) {
      const el = messagesContainerRef.current;
if (el) el.scrollTo({ top: el.scrollHeight, behavior: isLastMessageStreaming ? 'auto' : 'smooth' });
      if (!isLastMessageStreaming) {
        userScrolledUpRef.current = false;
        setUserScrolledUp(false);
        setShowScrollButton(false);
      }
    }
  }, [messages, isTyping, chatError, isLastMessageStreaming]);

  return (
    <div className="flex-1 flex flex-col  min-w-0 bg-[rgb(var(--background))] text-[rgb(var(--foreground))] overflow-hidden transition-colors relative">
      {/* Screen Reader Status Announcer */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {srAnnouncement}
      </div>

      {/* Header */}
      <header className="h-16 border-b border-[rgb(var(--border-default))] px-3 sm:px-6 flex items-center justify-between gap-2 bg-[rgb(var(--surface-1))/80] backdrop-blur-md z-10 flex-shrink-0 transition-colors">
        <div className="flex items-center space-x-2.5 sm:space-x-3 truncate min-w-0">
          {/* Mobile Sidebar Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleSidebar}
            className="lg:hidden min-h-[44px] min-w-[44px] p-2 rounded-xl text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))] hover:bg-[rgb(var(--surface-2))] transition-colors flex-shrink-0"
            aria-label="Open chat history"
          >
            <Menu className="w-5 h-5" />
          </Button>

          {/* Bot Avatar Chip */}
          <Tooltip>
            <TooltipTrigger asChild>
              <IconChip
                icon={IconComponent}
                botType={botType}
                size="lg"
                glow
                className="flex-shrink-0"
              />
            </TooltipTrigger>
            <TooltipContent side="right" align="start">
              <p className="text-xs font-medium">{botName}</p>
            </TooltipContent>
          </Tooltip>

          {/* Name, Status, Topic Guard */}
          <div className="truncate min-w-0">
            <div className="flex items-center space-x-2">
              <h1 className="text-sm sm:text-base font-bold text-[rgb(var(--foreground))] truncate">
                {botName}
              </h1>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex items-center">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'w-2 h-2 rounded-full transition-colors',
                        isConnected ? 'bg-[rgb(var(--success))] animate-pulse' : 'bg-[rgb(var(--warning))]'
                      )}
                      title={isConnected ? 'Real-time connected' : 'Connecting...'}
                    />
                    <span className="sr-only">{isConnected ? 'Connected' : 'Reconnecting'}</span>
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top">
                  {isConnected ? 'Real-time WebSocket Connected' : 'Connecting to real-time engine...'}
                </TooltipContent>
              </Tooltip>
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <p className="text-xs text-[rgb(var(--muted-foreground))] truncate max-w-[14rem] sm:max-w-xl">
                  <span className="text-[rgb(var(--accent))] font-medium">Topic guard:</span> I only talk about {topicHint}.
                </p>
              </TooltipTrigger>
              <TooltipContent side="bottom" align="start" className="max-w-xs">
                <p className="text-xs font-medium text-[rgb(var(--foreground))] mb-1">Allowed topics</p>
                <p className="text-xs text-[rgb(var(--muted-foreground))]">{topicHint}</p>
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Connection Status - Desktop */}
        <div className="hidden lg:flex items-center space-x-2 text-xs font-medium text-[rgb(var(--muted-foreground))] px-3 py-1.5 rounded-full bg-[rgb(var(--surface-2))] border border-[rgb(var(--border-default))] flex-shrink-0">
          <Radio aria-hidden="true" className={cn('w-3 h-3', isConnected ? 'text-[rgb(var(--success))]' : 'text-[rgb(var(--warning))]')} />
          <span>{isConnected ? 'Connected' : 'Reconnecting'}</span>
        </div>
      </header>

      {/* Messages Area */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        role="log"
        aria-label="Chat messages"
        aria-live="off"
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 sm:px-6 py-4 sm:py-6 space-y-4"
      >
        {/* Loading Skeletons */}
        {isLoadingMessages && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4 max-w-2xl mx-auto py-4"
          >
            <div className="flex justify-end">
              <Skeleton className="w-2/3 h-14 rounded-2xl" />
            </div>
            <div className="flex items-start space-x-3">
              <Skeleton className="w-8 h-8 rounded-xl flex-shrink-0" />
              <Skeleton className="w-4/5 h-24 rounded-2xl" />
            </div>
            <div className="flex items-start space-x-3">
              <Skeleton className="w-8 h-8 rounded-xl flex-shrink-0" />
              <Skeleton className="w-4/5 h-20 rounded-2xl" />
            </div>
          </motion.div>
        )}

        {/* Empty State */}
        {!isLoadingMessages && isEmpty && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="max-w-2xl mx-auto my-auto py-10 sm:py-16"
          >
            <EmptyStateWithChips
              icon={IconComponent}
              title={`How can ${botName} assist you today?`}
              description={`Specialized in ${topicHint}. Choose a suggested question below or type your own.`}
              chips={suggestedQuestions.map((q, i) => ({
                label: q,
                onClick: () => onSendMessage(q),
                disabled: isGenerating,
              }))}
            />
          </motion.div>
        )}

        {/* Messages */}
        {!isLoadingMessages && !isEmpty && (
          <AnimatePresence mode="popLayout">
            {messages.map((msg, index) => (
              <motion.div
                key={msg._id || index}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
              >
                <MessageBubble
                  message={msg}
                  botSlug={botSlug}
                  onRetry={onRetry}
                  onRate={onRateMessage}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        )}

        {/* Typing Indicator */}
        {isTyping && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-start space-x-3 my-2"
          >
            <IconChip icon={IconComponent} botType={botType} size="default" />
            <TypingDots variant="shimmer" />
          </motion.div>
        )}

        {/* Error States */}
        <AnimatePresence>
          {chatError && chatError.code === 'DAILY_LIMIT_EXCEEDED' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 rounded-2xl bg-[rgb(var(--warning-muted))] border border-[rgb(var(--warning))/30] text-[rgb(var(--warning))] flex items-start space-x-3 max-w-2xl mx-auto my-4 shadow-lg"
            >
              <Clock className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider">Daily Message Limit Reached</h4>
                <p className="mt-1 text-sm leading-relaxed">
                  {chatError.message || 'You have reached your daily message quota for today. Your limit will automatically reset in 24 hours at midnight.'}
                </p>
              </div>
            </motion.div>
          )}
          {chatError && chatError.code !== 'DAILY_LIMIT_EXCEEDED' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 rounded-2xl bg-[rgb(var(--destructive-muted))] border border-[rgb(var(--destructive))/30] text-[rgb(var(--destructive))] flex items-start justify-between gap-4 max-w-2xl mx-auto my-4 shadow-lg"
            >
              <div className="flex items-start space-x-3">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider">Generation Error ({chatError.code || 'ERROR'})</h4>
                  <p className="mt-1 text-sm">{chatError.message || 'An error occurred while communicating with the AI agent.'}</p>
                </div>
              </div>
              {typeof onRetry === 'function' && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={onRetry}
                  className="flex-shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                  <span>Retry</span>
                </Button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={messagesEndRef} />
      </div>

      {/* Scroll to Bottom Button */}
      <AnimatePresence>
        {showScrollButton && (
          <ScrollToBottom onClick={scrollToBottom} isStreaming={isGenerating} />
        )}
      </AnimatePresence>

      {/* Input Area */}
      <ChatInput
        onSend={onSendMessage}
        onStop={onStopGenerating}
        disabled={isGenerating}
        isGenerating={isGenerating}
        placeholder={`Ask ${botName} about ${topicHint.split(',')[0]}...`}
      />
    </div>
  );
}