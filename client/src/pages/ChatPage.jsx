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

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-[rgb(var(--background))] overflow-hidden transition-colors">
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