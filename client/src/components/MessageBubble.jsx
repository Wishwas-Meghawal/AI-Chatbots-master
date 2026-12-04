import { useState, useRef, useEffect, useCallback, memo } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { motion } from 'framer-motion';
import hljs from 'highlight.js';
import {
  Copy,
  Check,
  AlertTriangle,
  RotateCcw,
  ThumbsUp,
  ThumbsDown,
  Shield,
  Clipboard,
  ChevronDown,
  MessageSquare,
} from 'lucide-react';
import { getBotIcon } from '@/utils/constants';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { IconChip } from '@/components/ui/IconChip';
import { cn } from '@/lib/utils';
import {
  Dumbbell,
  Code,
  HeartPulse,
  Palette,
  GraduationCap,
  Bot,
} from 'lucide-react';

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

function getBotIconComponent(slug) {
  return BOT_ICON_COMPONENTS[slug?.toLowerCase()] || BOT_ICON_COMPONENTS.default;
}

function getBotType(slug) {
  return BOT_TYPE_MAP[slug?.toLowerCase()] || BOT_TYPE_MAP.default;
}

function CodeBlock({ language, value, isStreaming = false }) {
  const [copied, setCopied] = useState(false);
  const [highlighted, setHighlighted] = useState('');
  const preRef = useRef(null);

  useEffect(() => {
    if (preRef.current && value) {
      try {
        const highlightedCode = language && hljs.getLanguage(language)
          ? hljs.highlight(value, { language }).value
          : hljs.highlightAuto(value).value;
        setHighlighted(highlightedCode);
      } catch (e) {
        setHighlighted(value);
      }
    }
  }, [value, language]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      // Fallback
    }
  }, [value]);

  const displayLanguage = language || 'text';

  return (
    <div className="relative my-3 max-w-full rounded-xl overflow-hidden border border-[rgb(var(--border-default))] bg-[rgb(var(--surface-3))] text-[rgb(var(--foreground))]">
      {/* Code Header Bar */}
      <div className="flex items-center justify-between px-4 py-1.5 bg-[rgb(var(--surface-2))] border-b border-[rgb(var(--border-default))] text-xs text-[rgb(var(--muted-foreground))]">
        <span className="font-mono uppercase tracking-wider text-xs font-semibold text-[rgb(var(--accent))]">
          {displayLanguage}
        </span>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={handleCopy}
              type="button"
              className="inline-flex items-center justify-center space-x-1.5 min-h-[44px] sm:min-h-[32px] px-2.5 py-1 rounded-lg text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))] hover:bg-[rgb(var(--surface-3))] transition-colors"
              aria-label={copied ? 'Copied to clipboard' : 'Copy code'}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[rgb(var(--success))]" aria-hidden="true" />
                  <span className="text-[rgb(var(--success))] font-medium text-xs">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="font-medium text-xs">Copy</span>
                </>
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent side="top" align="center">
            {copied ? 'Copied to clipboard' : 'Copy code'}
          </TooltipContent>
        </Tooltip>
      </div>

      {/* Code Content */}
      <pre className="p-3 sm:p-4 overflow-x-auto max-w-full text-[13px] font-mono leading-relaxed selection:bg-[rgb(var(--accent))/30]" ref={preRef}>
        {highlighted ? (
          <code className="hljs" dangerouslySetInnerHTML={{ __html: highlighted }} />
        ) : (
          <code>{value}</code>
        )}
      </pre>
      <span className="sr-only" aria-live="polite">{copied ? 'Code copied to clipboard' : ''}</span>
    </div>
  );
}

function StreamingCaret() {
  return (
    <motion.span
      className="inline-block w-2 h-5 ml-0.5 align-bottom bg-[rgb(var(--accent))] rounded-sm"
      animate={{ opacity: [1, 0, 1] }}
      transition={{ duration: 0.8, repeat: Infinity, ease: 'easeInOut' }}
      aria-hidden="true"
    />
  );
}

function Timestamp({ dateString }) {
  if (!dateString) return null;
  const date = new Date(dateString);
  return (
    <time
      dateTime={date.toISOString()}
      className="text-xs text-[rgb(var(--muted-foreground))] font-mono opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity duration-200"
    >
      {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
    </time>
  );
}

function RatingButtons({ message, onRate, rating }) {
  const handleThumbClick = useCallback((newRating) => {
    if (typeof onRate !== 'function' || !message._id || message._id.startsWith('temp-') || message._id.startsWith('stream-')) {
      return;
    }
    const nextVal = rating === newRating ? null : newRating;
    onRate(message._id, nextVal);
  }, [message, onRate, rating]);

  return (
    <div className="flex items-center space-x-1">
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={() => handleThumbClick('up')}
            type="button"
            className={cn(
              'inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] p-1.5 rounded-lg border transition-all',
              rating === 'up'
                ? 'bg-[rgb(var(--success))/15] text-[rgb(var(--success))] border-[rgb(var(--success))/40] shadow-sm'
                : 'text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))] border-transparent hover:bg-[rgb(var(--surface-3))]'
            )}
            aria-label="Good response"
            aria-pressed={rating === 'up'}
          >
            <ThumbsUp className="w-4 h-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="top">Good response</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={() => handleThumbClick('down')}
            type="button"
            className={cn(
              'inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] p-1.5 rounded-lg border transition-all',
              rating === 'down'
                ? 'bg-[rgb(var(--destructive))/15] text-[rgb(var(--destructive))] border-[rgb(var(--destructive))/40] shadow-sm'
                : 'text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))] border-transparent hover:bg-[rgb(var(--surface-3))]'
            )}
            aria-label="Needs improvement"
            aria-pressed={rating === 'down'}
          >
            <ThumbsDown className="w-4 h-4" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="top">Needs improvement</TooltipContent>
      </Tooltip>
      {rating && (
        <span className="text-xs text-[rgb(var(--muted-foreground))] ml-1 font-medium">
          {rating === 'up' ? 'Helpful' : 'Not helpful'}
        </span>
      )}
    </div>
  );
}

function CopyButton({ message }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      // Fallback
    }
  }, [message.content]);

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={handleCopy}
            type="button"
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] p-1.5 rounded-lg text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))] hover:bg-[rgb(var(--surface-3))] transition-colors"
            aria-label={copied ? 'Copied' : 'Copy message'}
          >
            {copied ? (
              <Check className="w-4 h-4 text-[rgb(var(--success))]" aria-hidden="true" />
            ) : (
              <Clipboard className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent side="top">{copied ? 'Copied!' : 'Copy message'}</TooltipContent>
      </Tooltip>
      <span className="sr-only" aria-live="polite">{copied ? 'Message copied to clipboard' : ''}</span>
    </>
  );
}

function MessageActions({ message, onRate, rating }) {
  return (
    <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
      <CopyButton message={message} />
      <RatingButtons message={message} onRate={onRate} rating={rating} />
    </div>
  );
}

function RefusalCard({ message, onNavigateHome }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-start space-x-3 my-4 max-w-2xl"
      role="status"
      aria-live="polite"
    >
      <div className="w-9 h-9 rounded-xl bg-[rgb(var(--warning))/15] border border-[rgb(var(--warning))/30] flex items-center justify-center text-[rgb(var(--warning))] flex-shrink-0 mt-0.5 shadow-sm">
        <Shield className="w-4.5 h-4.5" />
      </div>
      <div className="flex-1 p-4 rounded-2xl bg-[rgb(var(--warning-muted))] border border-[rgb(var(--warning))/20] text-[rgb(var(--warning))] shadow-sm">
        <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider mb-2">
          <span>Out of scope</span>
        </div>
        <p className="text-sm leading-relaxed whitespace-pre-wrap">
          {message.content || 'I cannot answer this question as it falls outside my designated area of expertise.'}
        </p>
        <div className="mt-4 pt-3 border-t border-[rgb(var(--warning))/20] flex justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={onNavigateHome}
            className="gap-1.5 border-[rgb(var(--warning))/30] text-[rgb(var(--warning))] hover:bg-[rgb(var(--warning))/10]"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Try another bot</span>
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

function ErrorCard({ message, onRetry }) {
  const [showDetails, setShowDetails] = useState(false);

  const isQuotaError = message.content?.includes('quota') || message.content?.includes('limit');
  const isServiceError = message.content?.includes('service') || message.content?.includes('unavailable');

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-start space-x-3 my-4 max-w-2xl"
      role="alert"
      aria-live="assertive"
    >
      <div className="w-9 h-9 rounded-xl bg-[rgb(var(--destructive))/15] border border-[rgb(var(--destructive))/30] flex items-center justify-center text-[rgb(var(--destructive))] flex-shrink-0 mt-0.5 shadow-sm">
        <AlertTriangle className="w-4.5 h-4.5" />
      </div>
      <div className="flex-1 p-4 rounded-2xl bg-[rgb(var(--destructive-muted))] border border-[rgb(var(--destructive))/20] text-[rgb(var(--destructive))] shadow-sm">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-bold uppercase tracking-wider">
            {isQuotaError ? 'Daily limit reached' : isServiceError ? 'Service unavailable' : 'Generation error'}
          </h4>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => setShowDetails(!showDetails)}
                type="button"
                aria-expanded={showDetails}
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-[28px] sm:min-w-[28px] p-1 rounded text-[rgb(var(--destructive))/80] hover:text-[rgb(var(--destructive))] hover:bg-[rgb(var(--destructive))/10] transition-colors"
                aria-label={showDetails ? 'Hide details' : 'Show details'}
              >
                <ChevronDown className={cn('w-4 h-4 transition-transform', showDetails && 'rotate-180')} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">{showDetails ? 'Hide details' : 'Show details'}</TooltipContent>
          </Tooltip>
        </div>
        <p className="text-sm leading-relaxed">
          {message.content || 'An error occurred while generating a response. Please try again.'}
        </p>
        {showDetails && message.content && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mt-3 p-3 rounded-lg bg-[rgb(var(--surface-3))] border border-[rgb(var(--border-default))] text-xs font-mono text-[rgb(var(--muted-foreground))] overflow-x-auto"
          >
            {message.content}
          </motion.div>
        )}
        {typeof onRetry === 'function' && (
          <div className="mt-4 pt-3 border-t border-[rgb(var(--destructive))/20] flex justify-end">
            <Button
              variant="destructive"
              size="sm"
              onClick={onRetry}
              className="gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </Button>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function UserMessage({ message }) {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, x: 0 }}
      className="flex justify-end my-3 group"
    >
      <div className="flex flex-col items-end space-y-1 max-w-[85%] sm:max-w-[70%] min-w-0">
        <div className="p-3.5 sm:p-4 rounded-2xl rounded-br-sm bg-[rgb(var(--surface-3))] text-[rgb(var(--foreground))] border border-[rgb(var(--border-default))] shadow-sm text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
          {message.content}
        </div>
        <Timestamp dateString={message.createdAt} />
      </div>
    </motion.div>
  );
}

function AssistantMessage({ message, botSlug, onRetry, onRate }) {
  const navigate = useNavigate();
  const isStreaming = message.isStreaming;
  const isRefused = message.status === 'refused';
  const isError = message.status === 'error';
  const IconName = getBotIconComponent(botSlug);
  const botType = getBotType(botSlug);
  const rating = message.rating;

  if (isRefused) {
    return <RefusalCard message={message} onNavigateHome={() => navigate('/')} />;
  }

  if (isError) {
    return <ErrorCard message={message} onRetry={onRetry} />;
  }

  return (
    <article
      className="flex items-start space-x-2.5 sm:space-x-3 my-4 max-w-full sm:max-w-[85%] lg:max-w-[80%] group"
      aria-busy={isStreaming || undefined}
    >
      {/* Bot Avatar Chip */}
      <IconChip
        icon={IconName}
        botType={botType}
        size="default"
        className="flex-shrink-0 mt-1 self-start"
      />

      {/* Bubble Container */}
      <div className="flex-1 flex flex-col space-y-2 min-w-0">
        <div className="p-3.5 sm:p-4 rounded-2xl rounded-tl-sm bg-[rgb(var(--surface-2))] border border-[rgb(var(--border-default))] text-[rgb(var(--foreground))] shadow-sm text-sm sm:text-[15px] leading-[1.65] max-w-full sm:max-w-[70ch] break-words [overflow-wrap:anywhere] transition-colors group-hover:border-[rgb(var(--border-strong))]">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              code({ node, inline, className, children, ...props }) {
                const match = /language-(\w+)/.exec(className || '');
                const codeString = String(children).replace(/\n$/, '');

                if (!inline && match) {
                  return <CodeBlock language={match[1]} value={codeString} isStreaming={isStreaming} />;
                }
                if (!inline && codeString.includes('\n')) {
                  return <CodeBlock language="text" value={codeString} isStreaming={isStreaming} />;
                }
                return (
                  <code
                    className="px-1.5 py-0.5 rounded-md bg-[rgb(var(--surface-3))] text-[rgb(var(--foreground))] font-mono text-[12px] border border-[rgb(var(--border-default))] break-words"
                    {...props}
                  >
                    {children}
                  </code>
                );
              },
              p({ children }) {
                return <p className="mb-2.5 last:mb-0">{children}</p>;
              },
              ul({ children }) {
                return <ul className="list-disc pl-5 mb-2.5 space-y-1.5">{children}</ul>;
              },
              ol({ children }) {
                return <ol className="list-decimal pl-5 mb-2.5 space-y-1.5">{children}</ol>;
              },
              li({ children }) {
                return <li className="ml-2">{children}</li>;
              },
              a({ href, children }) {
                return (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[rgb(var(--accent))] hover:underline underline-offset-2 font-medium"
                  >
                    {children}
                  </a>
                );
              },
              blockquote({ children }) {
                return (
                  <blockquote className="border-l-3 border-[rgb(var(--accent))/50] pl-4 italic text-[rgb(var(--muted-foreground))] my-2">
                    {children}
                  </blockquote>
                );
              },
              h1({ children }) {
                return <h1 className="text-xl font-bold mt-4 mb-2">{children}</h1>;
              },
              h2({ children }) {
                return <h2 className="text-lg font-bold mt-4 mb-2">{children}</h2>;
              },
              h3({ children }) {
                return <h3 className="text-base font-bold mt-3 mb-1.5">{children}</h3>;
              },
              table({ children }) {
                return (
                  <div className="overflow-x-auto max-w-full my-3 rounded-xl border border-[rgb(var(--border-default))]">
                    <table className="w-full border-collapse text-sm">
                      {children}
                    </table>
                  </div>
                );
              },
              thead({ children }) {
                return <thead className="border-b border-[rgb(var(--border-default))]">{children}</thead>;
              },
              tbody({ children }) {
                return <tbody>{children}</tbody>;
              },
              tr({ children }) {
                return <tr className="border-b border-[rgb(var(--border-subtle))] last:border-0">{children}</tr>;
              },
              th({ children }) {
                return <th className="px-3 py-2 text-left font-semibold bg-[rgb(var(--surface-3))]">{children}</th>;
              },
              td({ children }) {
                return <td className="px-3 py-2">{children}</td>;
              },
              hr() {
                return <hr className="my-4 border-[rgb(var(--border-default))]" />;
              },
            }}
          >
            {message.content}
          </ReactMarkdown>

          {/* Streaming caret */}
          {isStreaming && <StreamingCaret />}
        </div>

        {/* Actions: Timestamp, Copy, Rating */}
        <div className="flex items-center justify-between gap-2 px-1 text-xs text-[rgb(var(--muted-foreground))]">
          <Timestamp dateString={message.createdAt} />
          <div className="flex items-center gap-1">
            {!isStreaming && message._id && !message._id.startsWith('temp-') && !message._id.startsWith('stream-') && (
              <MessageActions message={message} onRate={onRate} rating={rating} />
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

const MessageBubble = memo(function MessageBubble({
  message,
  botSlug = '',
  onRetry,
  onRate,
}) {
  const isUser = message.role === 'user' || message.sender === 'user';

  if (isUser) {
    return <UserMessage message={message} />;
  }

  return (
    <AssistantMessage
      message={message}
      botSlug={botSlug}
      onRetry={onRetry}
      onRate={onRate}
    />
  );
});

MessageBubble.displayName = 'MessageBubble';

export default MessageBubble;