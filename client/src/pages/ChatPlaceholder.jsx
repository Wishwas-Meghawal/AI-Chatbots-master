import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { botService } from '../services/botService';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import { getBotIcon } from '../utils/constants';
import {
  ArrowLeft,
  ShieldCheck,
  Zap,
  Sparkles,
  Radio,
  Send,
  Loader2,
  Terminal,
} from 'lucide-react';

export default function ChatPlaceholder() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { socket, isConnected, socketError, sendMessage } = useSocket();

  const [bot, setBot] = useState(null);
  const [loading, setLoading] = useState(true);

  // Mini live socket tester state
  const [testInput, setTestInput] = useState('');
  const [testEvents, setTestEvents] = useState([]);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    let mounted = true;
    const loadBot = async () => {
      try {
        const found = await botService.getBotBySlug(slug);
        if (mounted) setBot(found);
      } catch (e) {
        // Fallback display if fetch fails
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadBot();
    return () => {
      mounted = false;
    };
  }, [slug]);

  // Listen to Socket.io events for live verification
  useEffect(() => {
    if (!socket) return;

    const handleTyping = (data) => {
      setIsTyping(data.isTyping);
      setTestEvents((prev) => [
        ...prev,
        { type: 'typing', text: `Bot started typing...` },
      ]);
    };

    const handleToken = (data) => {
      setTestEvents((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.type === 'streaming') {
          return [
            ...prev.slice(0, -1),
            { type: 'streaming', text: last.text + data.token },
          ];
        }
        return [...prev, { type: 'streaming', text: data.token }];
      });
    };

    const handleDone = (data) => {
      setIsTyping(false);
      setTestEvents((prev) => [
        ...prev,
        { type: 'done', text: `Message completed (ID: ${data.messageId})` },
      ]);
    };

    const handleRefused = (data) => {
      setIsTyping(false);
      setTestEvents((prev) => [
        ...prev,
        {
          type: 'refused',
          text: `[Topic Guard Refusal]: ${data.message?.content || 'Refused'}`,
        },
      ]);
    };

    const handleError = (data) => {
      setIsTyping(false);
      setTestEvents((prev) => [
        ...prev,
        {
          type: 'error',
          text: `[Socket Error ${data.code}]: ${data.message}`,
        },
      ]);
    };

    socket.on('chat:typing', handleTyping);
    socket.on('chat:token', handleToken);
    socket.on('chat:done', handleDone);
    socket.on('chat:refused', handleRefused);
    socket.on('chat:error', handleError);

    return () => {
      socket.off('chat:typing', handleTyping);
      socket.off('chat:token', handleToken);
      socket.off('chat:done', handleDone);
      socket.off('chat:refused', handleRefused);
      socket.off('chat:error', handleError);
    };
  }, [socket]);

  const botName = bot?.name || (slug ? slug.replace(/-/g, ' ').toUpperCase() : 'AI Assistant');
  const botIcon = getBotIcon(slug);
  const category = bot?.category || 'Specialized Bot';
  const description = bot?.description || 'Custom configured agent with guardrails and domain expertise.';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      {/* Back button */}
      <Link
        to="/"
        className="inline-flex items-center space-x-2 text-sm text-slate-400 hover:text-white transition-colors mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to all bots</span>
      </Link>

      {/* Bot Header Card */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-xl backdrop-blur-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-4xl shadow-inner">
              <span>{botIcon}</span>
            </div>
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{botName}</h1>
                <span className="px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full">
                  {category}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-400 leading-relaxed max-w-2xl">{description}</p>
            </div>
          </div>

          {/* Real-time Socket Connection Badge */}
          <div
            className={`inline-flex items-center space-x-2 px-3 py-1.5 rounded-full text-xs font-semibold border ${
              isConnected
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
              }`}
            />
            <Radio className="w-3.5 h-3.5" />
            <span>{isConnected ? 'Socket.io Connected' : 'Connecting Socket...'}</span>
          </div>
        </div>

        {/* Day 8 Real-time Verification Callout */}
        <div className="mt-8 pt-8 border-t border-slate-800/80 space-y-6">
          <div className="p-6 rounded-2xl bg-indigo-950/30 border border-indigo-500/20 space-y-3">
            <div className="flex items-center space-x-2 text-indigo-400">
              <Sparkles className="w-5 h-5" />
              <h3 className="text-sm font-bold uppercase tracking-wider">
                Day 8 Real-time Engine Active
              </h3>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Authenticated session active for <strong className="text-white">{user?.name}</strong>.
              Socket.io handshake is authenticated using in-memory JWT tokens. Full token streaming,
              Topic Guard refusals, and rate limits are live on the backend.
            </p>
          </div>

          {/* Planned Features Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/60 flex items-start space-x-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold text-slate-200">Topic Guard Protection</h4>
                <p className="text-xs text-slate-400 mt-1">
                  Out-of-scope messages emit <code className="text-indigo-300">chat:refused</code> with tailored refusal messages.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/60 flex items-start space-x-3">
              <Zap className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold text-slate-200">Token-by-Token Streaming</h4>
                <p className="text-xs text-slate-400 mt-1">
                  In-scope messages emit <code className="text-indigo-300">chat:typing</code>, token events via <code className="text-indigo-300">chat:token</code>, and finish with <code className="text-indigo-300">chat:done</code>.
                </p>
              </div>
            </div>
          </div>

          {/* Action */}
          <div className="flex justify-between items-center pt-2">
            <div className="text-xs text-slate-500">
              Socket ID: <code className="text-slate-400">{socket?.id || 'Pending handshake...'}</code>
            </div>
            <Link
              to="/"
              className="px-5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700/60 transition-all"
            >
              Explore Other Personas
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
