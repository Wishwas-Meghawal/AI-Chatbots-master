export default function SkeletonCard() {
  return (
    <div className="bg-[rgb(var(--surface-1))] rounded-2xl p-6 border border-[rgb(var(--border-default))] animate-pulse flex flex-col justify-between min-h-[240px]">
      <div>
        <div className="flex items-start justify-between mb-4">
          <div className="w-14 h-14 rounded-2xl bg-[rgb(var(--surface-2))]" />
          <div className="w-16 h-6 rounded-full bg-[rgb(var(--surface-2))]" />
        </div>
        <div className="w-3/4 h-5 rounded bg-[rgb(var(--surface-2))] mb-3" />
        <div className="space-y-2">
          <div className="w-full h-3 rounded bg-[rgb(var(--surface-3))]" />
          <div className="w-5/6 h-3 rounded bg-[rgb(var(--surface-3))]" />
          <div className="w-2/3 h-3 rounded bg-[rgb(var(--surface-3))]" />
        </div>
      </div>
      <div className="mt-6 pt-4 border-t border-[rgb(var(--border-default))]">
        <div className="w-full h-10 rounded-xl bg-[rgb(var(--surface-2))]" />
      </div>
    </div>
  );
}
