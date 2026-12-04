import { Link } from 'react-router-dom';
import { MessageSquare, ArrowRight } from 'lucide-react';
import { getBotIcon } from '../utils/constants';

export default function BotCard({ bot }) {
  const icon = getBotIcon(bot.slug);

  return (
    <div className="group relative bg-slate-900/60 hover:bg-slate-900/90 rounded-2xl p-6 border border-slate-800 hover:border-indigo-500/50 shadow-lg shadow-black/20 hover:shadow-indigo-500/5 transition-all duration-300 flex flex-col justify-between">
      <div>
        {/* Top Header: Icon & Category */}
        <div className="flex items-start justify-between mb-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-3xl shadow-inner group-hover:scale-110 transition-transform">
            <span>{icon}</span>
          </div>
          <span className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider bg-slate-800/80 text-indigo-400 border border-slate-700/50 rounded-full">
            {bot.category || 'General'}
          </span>
        </div>

        {/* Title & Description */}
        <h3 className="text-lg font-bold text-slate-100 group-hover:text-indigo-400 transition-colors">
          {bot.name}
        </h3>
        <p className="mt-2 text-sm text-slate-400 line-clamp-3 leading-relaxed">
          {bot.description || 'Custom conversational AI agent tuned with specialized domain instructions.'}
        </p>
      </div>

      {/* Action Footer */}
      <div className="mt-6 pt-4 border-t border-slate-800/80">
        <Link
          to={`/chat/${bot.slug}`}
          className="w-full inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-slate-800 hover:bg-indigo-600 text-slate-200 hover:text-white border border-slate-700/60 hover:border-transparent transition-all shadow-sm"
        >
          <MessageSquare className="w-4 h-4" />
          <span>Start chat</span>
          <ArrowRight className="w-4 h-4 ml-1 opacity-60 group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>
    </div>
  );
}
