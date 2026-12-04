import { Link } from 'react-router-dom';
import { MessageSquare, ArrowRight } from 'lucide-react';
import { getBotIcon } from '../utils/constants';

export default function BotCard({ bot }) {
  const icon = getBotIcon(bot.slug);

  return (
    <div className="group relative bg-[rgb(var(--surface-1))] hover:bg-[rgb(var(--surface-2))] rounded-2xl p-6 border border-[rgb(var(--border-default))] hover:border-[rgb(var(--accent))/50] shadow-sm transition-all duration-300 flex flex-col justify-between">
      <div>
        {/* Top Header: Icon & Category */}
        <div className="flex items-start justify-between mb-4">
          <div className="w-14 h-14 rounded-2xl bg-[rgb(var(--accent-muted))] border border-[rgb(var(--accent))/20] flex items-center justify-center text-3xl shadow-inner group-hover:scale-105 transition-transform" aria-hidden="true">
            <span>{icon}</span>
          </div>
          <span className="px-2.5 py-1 text-xs font-semibold uppercase tracking-wider bg-[rgb(var(--surface-2))] text-[rgb(var(--accent))] border border-[rgb(var(--border-default))] rounded-full">
            {bot.category || 'General'}
          </span>
        </div>

        {/* Title & Description */}
        <h3 className="text-lg font-bold text-[rgb(var(--foreground))] group-hover:text-[rgb(var(--accent))] transition-colors">
          {bot.name}
        </h3>
        <p className="mt-2 text-sm text-[rgb(var(--muted-foreground))] line-clamp-3 leading-relaxed">
          {bot.description || 'Custom conversational AI agent tuned with specialized domain instructions.'}
        </p>
      </div>

      {/* Action Footer */}
      <div className="mt-6 pt-4 border-t border-[rgb(var(--border-default))]">
        <Link
          to={`/chat/${bot.slug}`}
          className="w-full min-h-[44px] inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[rgb(var(--surface-2))] hover:bg-[rgb(var(--accent))] text-[rgb(var(--foreground))] hover:text-[rgb(var(--accent-foreground))] border border-[rgb(var(--border-default))] hover:border-transparent transition-all shadow-sm"
        >
          <MessageSquare className="w-4 h-4" aria-hidden="true" />
          <span>Start chat</span>
          <ArrowRight className="w-4 h-4 ml-1 opacity-70 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
