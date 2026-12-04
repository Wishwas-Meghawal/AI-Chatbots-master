import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { botService } from '@/services/botService';
import { useChat } from '@/hooks/useChat';
import { useSocket } from '@/hooks/useSocket';
import ConversationSidebar from '@/components/ConversationSidebar';
import ChatWindow from '@/components/ChatWindow';

export default function ChatPage() {
  const { slug } = useParams();
  const [bot, setBot] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Socket connection state
  const { isConnected } = useSocket();

  // Chat orchestration hook with Day 10 extensions
  const {
    conversations,
    currentConversation,
    messages,
    isLoadingConversations,
    isLoadingMessages,
    isTyping,
    isGenerating,
    chatError,
    selectConversation,
    startNewChat,
    renameConversation,
    deleteConversation,
    rateMessage,
    stopGenerating,
    sendMessage,
    retryLastMessage,
  } = useChat(slug);

  // Load bot details
  useEffect(() => {
    let mounted = true;
    const loadBot = async () => {
      try {
        const found = await botService.getBotBySlug(slug);
        if (mounted) setBot(found);
      } catch (e) {
        // Fallback display
      }
    };
    loadBot();
    return () => {
      mounted = false;
    };
  }, [slug]);

  // Global workspace keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      const hasOpenOverlay = document.querySelector('[role="dialog"], [role="menu"]');
      if (e.key === 'Escape' && isGenerating && !hasOpenOverlay) {
        e.preventDefault();
        stopGenerating();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        startNewChat();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setIsSidebarOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGenerating, stopGenerating, startNewChat]);

  return (
    <div className="relative flex h-[calc(100dvh-4rem)] bg-[rgb(var(--background))] overflow-hidden transition-colors">
      <a
        href="#chat-composer"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:px-3.5 focus:py-2 focus:rounded-xl focus:bg-[rgb(var(--accent))] focus:text-[rgb(var(--accent-foreground))] focus:text-xs focus:font-semibold focus:shadow-lg"
      >
        Skip to message composer
      </a>
      {/* 1. Left Conversation Sidebar (Desktop sticky / Mobile Sheet drawer) */}
      <ConversationSidebar
        conversations={conversations}
        activeId={currentConversation?._id}
        onSelect={selectConversation}
        onNewChat={startNewChat}
        onRename={renameConversation}
        onDelete={deleteConversation}
        isLoading={isLoadingConversations}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        botName={bot?.name || slug}
      />

      {/* 2. Main Chat Area */}
      <ChatWindow
        bot={bot}
        botSlug={slug}
        messages={messages}
        isLoadingMessages={isLoadingMessages}
        isTyping={isTyping}
        isGenerating={isGenerating}
        chatError={chatError}
        onSendMessage={sendMessage}
        onStopGenerating={stopGenerating}
        onRateMessage={rateMessage}
        onRetry={retryLastMessage}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        isConnected={isConnected}
      />
    </div>
  );
}