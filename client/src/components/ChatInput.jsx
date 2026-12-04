import { useState, useRef, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Send, Loader2, Square, X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

const MAX_INPUT_CHARS = 4000;

export default function ChatInput({
  onSend,
  onStop,
  disabled = false,
  isGenerating = false,
  placeholder = 'Type your question...',
}) {
  const [text, setText] = useState('');
  const textareaRef = useRef(null);

  const charCount = useMemo(() => text.length, [text]);
  const isNearLimit = charCount > MAX_INPUT_CHARS * 0.8;
  const isOverLimit = charCount > MAX_INPUT_CHARS;

  // Auto-resize textarea height to fit content up to ~6 lines (160px)
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const newHeight = Math.min(textareaRef.current.scrollHeight, 160);
      textareaRef.current.style.height = `${newHeight}px`;
    }
  }, [text]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent?.isComposing) {
      e.preventDefault();
      if (!isOverLimit) {
        handleSend();
      }
    }
  };

  const handleSend = () => {
    if (disabled || isGenerating || !text.trim() || isOverLimit) return;
    onSend(text.trim());
    setText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleClear = () => {
    setText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    textareaRef.current?.focus();
  };

  return (
    <div className="relative border-t border-[rgb(var(--border-default))] bg-[rgb(var(--surface-1))/80] backdrop-blur-md p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:p-4 transition-colors">
      {/* Stop Generating Button */}
      <AnimatePresence>
        {isGenerating && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="max-w-4xl mx-auto flex justify-center mb-2.5"
          >
            <Button
              variant="outline"
              size="sm"
              onClick={onStop}
              className="min-h-[44px] sm:min-h-0 gap-2 border-[rgb(var(--destructive))/30] text-[rgb(var(--destructive))] hover:bg-[rgb(var(--destructive-muted))]"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Stop generating</span>
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-4xl mx-auto">
        <div className="relative bg-[rgb(var(--surface-2))] border border-[rgb(var(--border-default))] rounded-2xl overflow-hidden transition-all focus-within:border-[rgb(var(--accent))/50] focus-within:ring-2 focus-within:ring-[rgb(var(--accent))/20]">
          <div className="flex items-end space-x-2 p-2">
            <div className="flex-1 relative">
              <Textarea
                ref={textareaRef}
                id="chat-composer"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={disabled || isGenerating || isOverLimit}
                rows={1}
                placeholder={
                  isGenerating
                    ? 'Bot is generating response...'
                    : disabled
                    ? 'Please wait...'
                    : isOverLimit
                    ? `Maximum ${MAX_INPUT_CHARS} characters reached`
                    : placeholder
                }
                className={cn(
                  'min-h-[44px] bg-transparent px-3 sm:px-4 py-2.5 sm:py-3 pr-10 text-base sm:text-sm text-[rgb(var(--foreground))] placeholder:text-[rgb(var(--muted-foreground))] focus:outline-none focus:ring-0 resize-none max-h-[160px] leading-relaxed disabled:opacity-50 border-0',
                  isOverLimit && 'border-b border-[rgb(var(--destructive))/30]'
                )}
                aria-label="Chat message input"
                aria-describedby={(isNearLimit || isOverLimit) ? 'char-counter' : undefined}
              />
              {/* Clear button */}
              {text && !isGenerating && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] p-1 rounded-lg text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--destructive))] hover:bg-[rgb(var(--surface-3))] transition-colors"
                  aria-label="Clear input"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Send/Stop Button */}
            <Button
              type="button"
              onClick={isGenerating ? onStop : handleSend}
              disabled={disabled || isGenerating || !text.trim() || isOverLimit}
              size="icon"
              className={cn(
                'h-11 w-11 sm:h-10 sm:w-10 flex-shrink-0 rounded-xl transition-all active:scale-95',
                isGenerating
                  ? 'bg-[rgb(var(--surface-3))] text-[rgb(var(--muted-foreground))]'
                  : 'bg-[rgb(var(--accent))] text-[rgb(var(--accent-foreground))] hover:bg-[rgb(var(--accent))]/90 shadow-md shadow-[rgb(var(--accent))]/25'
              )}
              aria-label={isGenerating ? 'Stop generating' : 'Send message (Enter)'}
            >
              {isGenerating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>

          {/* Character Counter & Hints */}
          {(isNearLimit || isOverLimit || isGenerating) && (
            <div
              id="char-counter"
              className="px-4 pb-3 flex items-center justify-between text-xs transition-opacity"
              role={isOverLimit ? 'alert' : undefined}
              aria-live={isOverLimit ? 'polite' : 'off'}
            >
              <span className={cn(
                'flex items-center gap-1.5',
                isOverLimit ? 'text-[rgb(var(--destructive))]' : isNearLimit ? 'text-[rgb(var(--warning))]' : 'text-[rgb(var(--muted-foreground))]'
              )}>
                {isOverLimit && <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{charCount.toLocaleString()} / {MAX_INPUT_CHARS.toLocaleString()}</span>
              </span>
              <span className="hidden sm:flex items-center gap-3 text-[rgb(var(--muted-foreground))]">
                <kbd className="px-1.5 py-0.5 rounded bg-[rgb(var(--surface-3))] border border-[rgb(var(--border-default))] text-[11px] font-mono">
                  Enter
                </kbd>
                <span className="text-[11px]">to send</span>
                <kbd className="px-1.5 py-0.5 rounded bg-[rgb(var(--surface-3))] border border-[rgb(var(--border-default))] text-[11px] font-mono">
                  Shift + Enter
                </kbd>
                <span className="text-[11px]">new line</span>
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}