import { useState, useMemo } from 'react';
import {
  Plus,
  MessageSquare,
  X,
  Clock,
  Pencil,
  Trash2,
  Check,
  ArrowLeft,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

function formatTimestamp(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } else if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    return `${diffDays}d ago`;
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function groupConversations(conversations = []) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const groups = { today: [], yesterday: [], earlier: [] };

  conversations.forEach((conv) => {
    const convDate = new Date(conv.lastMessageAt || conv.createdAt);
    convDate.setHours(0, 0, 0, 0);
    const time = convDate.getTime();

    if (time === today.getTime()) {
      groups.today.push(conv);
    } else if (time === yesterday.getTime()) {
      groups.yesterday.push(conv);
    } else {
      groups.earlier.push(conv);
    }
  });

  return groups;
}

function ConversationItem({
  conv,
  isActive,
  isEditing,
  editTitle,
  onSelect,
  onStartRename,
  onSaveRename,
  onCancelRename,
  onOpenDeleteDialog,
  onClose,
}) {
  const title = conv.title && conv.title.trim() !== '' ? conv.title : 'New Conversation';
  const timeLabel = formatTimestamp(conv.lastMessageAt || conv.createdAt);

  return (
    <li className="list-none">
      <div
        className={cn(
          'w-full rounded-xl transition-colors duration-200 group relative',
          isActive
            ? 'bg-[rgb(var(--accent-muted))] border border-[rgb(var(--accent))/30] text-[rgb(var(--foreground))] shadow-sm'
            : 'hover:bg-[rgb(var(--surface-2))] border border-transparent text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))]'
        )}
      >
        {isEditing ? (
          <div className="flex items-center space-x-1.5 p-2">
            <Input
              autoFocus
              value={editTitle}
              onChange={(e) => onSaveRename(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onSaveRename(editTitle, true);
                if (e.key === 'Escape') onCancelRename();
              }}
              aria-label="Conversation title"
              className="flex-1 h-9 px-2.5 py-1 text-xs bg-[rgb(var(--surface-1))] border border-[rgb(var(--accent))] rounded-lg text-[rgb(var(--foreground))]"
              placeholder="Conversation title"
            />
            <button
              onClick={() => onSaveRename(editTitle, true)}
              type="button"
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] lg:min-h-[32px] lg:min-w-[32px] p-1.5 rounded-lg text-[rgb(var(--success))] hover:bg-[rgb(var(--success-muted))] transition-colors"
              aria-label="Save title"
              title="Save"
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              onClick={onCancelRename}
              type="button"
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] lg:min-h-[32px] lg:min-w-[32px] p-1.5 rounded-lg text-[rgb(var(--muted-foreground))] hover:bg-[rgb(var(--surface-3))] transition-colors"
              aria-label="Cancel rename"
              title="Cancel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="relative flex items-center">
            <button
              type="button"
              onClick={() => {
                onSelect(conv._id);
                if (onClose) onClose();
              }}
              aria-current={isActive ? 'page' : undefined}
              className="w-full text-left p-2.5 pr-12 rounded-xl flex flex-col space-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--ring))]"
            >
              <div className="flex items-center space-x-2 text-xs font-medium w-full min-w-0">
                <MessageSquare
                  aria-hidden="true"
                  className={cn(
                    'w-3.5 h-3.5 flex-shrink-0',
                    isActive ? 'text-[rgb(var(--accent))]' : 'text-[rgb(var(--muted-foreground))] group-hover:text-[rgb(var(--foreground))]'
                  )}
                />
                <span className="truncate">{title}</span>
              </div>

              <div className="flex items-center text-xs text-[rgb(var(--muted-foreground))] pl-5">
                <span>{timeLabel}</span>
              </div>
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center min-h-[44px] min-w-[44px] lg:min-h-[30px] lg:min-w-[30px] p-1.5 rounded-lg opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 focus-visible:opacity-100 text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--foreground))] hover:bg-[rgb(var(--surface-3))] transition-opacity duration-200"
                  title="More options"
                  aria-label={`Options for ${title}`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                  </svg>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem
                  onClick={() => onStartRename(conv)}
                  className="flex items-center gap-2 min-h-[40px] sm:min-h-0"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Rename
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => onOpenDeleteDialog(conv)}
                  className="flex items-center gap-2 min-h-[40px] sm:min-h-0 text-[rgb(var(--destructive))] focus:bg-[rgb(var(--destructive-muted))]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>
    </li>
  );
}

export default function ConversationSidebar({
  conversations = [],
  activeId = null,
  onSelect,
  onNewChat,
  onRename,
  onDelete,
  isLoading = false,
  isOpen = false,
  onClose,
  botName = 'Bot',
}) {
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const groups = useMemo(() => groupConversations(conversations), [conversations]);

  const startRename = (conv) => {
    setEditingId(conv._id);
    setEditTitle(conv.title || 'New Conversation');
  };

  const saveRename = (newTitle, shouldClose = false) => {
    if (newTitle.trim() && onRename) {
      onRename(editingId, newTitle.trim());
    }
    if (shouldClose) {
      setEditingId(null);
    }
  };

  const cancelRename = () => {
    setEditingId(null);
  };

  const openDeleteDialog = (conv) => {
    setDeleteTarget(conv);
  };

  const confirmDelete = () => {
    if (deleteTarget && onDelete) {
      onDelete(deleteTarget._id);
    }
    setDeleteTarget(null);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[rgb(var(--surface-1))] border-r border-[rgb(var(--border-default))] text-[rgb(var(--foreground))] w-72 flex-shrink-0">
      {/* Sidebar Header & New Chat Button */}
      <div className="p-4 border-b border-[rgb(var(--border-default))] space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))]">
            <Clock className="w-3.5 h-3.5 text-[rgb(var(--accent))]" aria-hidden="true" />
            <span>Chat History</span>
          </div>
        </div>

        <Button
          onClick={() => {
            onNewChat();
            if (onClose) onClose();
          }}
          type="button"
          className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-[rgb(var(--accent))] hover:bg-[rgb(var(--accent))]/90 text-[rgb(var(--accent-foreground))] shadow-md shadow-[rgb(var(--accent))]/25 transition-all active:scale-[0.99]"
        >
          <Plus className="w-4 h-4" />
          <span>New Chat</span>
        </Button>
      </div>

      {/* Conversations List */}
      <nav aria-label="Conversations" className="flex-1 overflow-y-auto p-2 space-y-3">
        {renderConversationsList()}
      </nav>

      {/* Sidebar Footer */}
      <div className="p-3 border-t border-[rgb(var(--border-default))]">
        <Link
          to="/"
          onClick={onClose}
          className="flex items-center justify-center gap-2 min-h-[40px] rounded-xl text-xs text-[rgb(var(--muted-foreground))] hover:text-[rgb(var(--accent))] hover:bg-[rgb(var(--surface-2))] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to all bots</span>
        </Link>
      </div>
    </div>
  );

  function renderConversationsList() {
    if (isLoading) {
      return (
        <div className="p-2 space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-14 rounded-xl" />
          ))}
        </div>
      );
    }

    if (conversations.length === 0) {
      return (
        <EmptyState
          icon={MessageSquare}
          title="No conversations yet"
          description={`Start a chat with ${botName} to see your history here.`}
          variant="subtle"
          className="py-8"
        />
      );
    }

    const groupOrder = [
      { key: 'today', label: 'Today' },
      { key: 'yesterday', label: 'Yesterday' },
      { key: 'earlier', label: 'Earlier' },
    ];

    return groupOrder.map(({ key, label }) => {
      const groupConvs = groups[key];
      if (!groupConvs.length) return null;

      return (
        <div key={key} className="space-y-1">
          <div className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-[rgb(var(--muted-foreground))]">
            {label}
          </div>
          <ul className="space-y-1">
            {groupConvs.map((conv) => (
              <ConversationItem
                key={conv._id}
                conv={conv}
                isActive={conv._id === activeId}
                isEditing={editingId === conv._id}
                editTitle={editTitle}
                onSelect={onSelect}
                onStartRename={startRename}
                onSaveRename={(title, submit) => {
                  setEditTitle(title);
                  if (submit) saveRename(title, true);
                }}
                onCancelRename={cancelRename}
                onOpenDeleteDialog={openDeleteDialog}
                onClose={onClose}
              />
            ))}
          </ul>
        </div>
      );
    });
  }

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block h-[calc(100dvh-4rem)] sticky top-16">
        {sidebarContent}
      </aside>

      {/* Mobile Sheet Drawer */}
      <Sheet open={isOpen} onOpenChange={(open) => { if (!open && onClose) onClose(); }}>
        <SheetContent side="left" className="flex flex-col w-[86vw] max-w-xs p-0 h-[100dvh]">
          <SheetHeader className="px-4 py-3 border-b border-[rgb(var(--border-default))]">
            <SheetTitle className="text-base">Chat History</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto">
            <div className="p-4 space-y-3">
              <Button
                onClick={() => {
                  onNewChat();
                  if (onClose) onClose();
                }}
                type="button"
                className="w-full min-h-[44px] flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-[rgb(var(--accent))] hover:bg-[rgb(var(--accent))]/90 text-[rgb(var(--accent-foreground))] shadow-md shadow-[rgb(var(--accent))]/25 transition-all active:scale-[0.99]"
              >
                <Plus className="w-4 h-4" />
                <span>New Chat</span>
              </Button>
              <nav aria-label="Conversations">
                {renderConversationsList()}
              </nav>
            </div>
          </div>
          <div className="p-4 border-t border-[rgb(var(--border-default))]">
            <Button variant="outline" className="w-full min-h-[44px] justify-start" asChild>
              <Link to="/" onClick={onClose}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to all bots
              </Link>
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogTitle>Delete Conversation?</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete{" "}
            <strong className="text-[rgb(var(--foreground))]">
              "{deleteTarget?.title || 'New Conversation'}"
            </strong>
            ? All messages in this conversation will be permanently removed.
          </DialogDescription>
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-4">
            <Button variant="outline" className="min-h-[44px] sm:min-h-0" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" className="min-h-[44px] sm:min-h-0" onClick={confirmDelete}>
              <Trash2 className="w-3.5 h-3.5 mr-2" />
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}