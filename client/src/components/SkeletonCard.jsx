export default function SkeletonCard() {
  return (
    <div className="bg-slate-900/40 rounded-2xl p-6 border border-slate-800 animate-pulse flex flex-col justify-between min-h-[240px]">
      <div>
        <div className="flex items-start justify-between mb-4">
          <div className="w-14 h-14 rounded-2xl bg-slate-800" />
          <div className="w-16 h-6 rounded-full bg-slate-800" />
        </div>
        <div className="w-3/4 h-5 rounded bg-slate-800 mb-3" />
        <div className="space-y-2">
          <div className="w-full h-3 rounded bg-slate-800/60" />
          <div className="w-5/6 h-3 rounded bg-slate-800/60" />
          <div className="w-2/3 h-3 rounded bg-slate-800/60" />
        </div>
      </div>
      <div className="mt-6 pt-4 border-t border-slate-800/60">
        <div className="w-full h-10 rounded-xl bg-slate-800" />
      </div>
    </div>
  );
}
