export const RepoCardSkeleton = ({ count = 6 }) => (
  <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="animate-pulse rounded-xl border border-slate-800 bg-slate-900/60 p-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="h-5 w-2/3 rounded bg-slate-800" />
          <div className="h-5 w-12 rounded-full bg-slate-800" />
        </div>
        <div className="mt-3 h-4 w-full rounded bg-slate-800/80" />
        <div className="mt-2 h-4 w-4/5 rounded bg-slate-800/80" />
        <div className="mt-5 flex gap-2">
          <div className="h-5 w-16 rounded bg-slate-800" />
          <div className="h-5 w-14 rounded bg-slate-800" />
        </div>
      </div>
    ))}
  </div>
);

export const SavedRepoCardSkeleton = ({ count = 4 }) => (
  <div className="mt-6 grid gap-5 md:grid-cols-2">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60 p-6"
      >
        <div className="flex items-center justify-between">
          <div className="h-6 w-1/2 rounded bg-slate-800" />
          <div className="h-5 w-20 rounded bg-slate-800" />
        </div>
        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <div className="h-3 w-24 rounded bg-slate-800" />
          <div className="mt-3 h-4 w-full rounded bg-slate-800/80" />
          <div className="mt-2 h-4 w-5/6 rounded bg-slate-800/80" />
        </div>
        <div className="mt-4 flex gap-2">
          <div className="h-5 w-16 rounded bg-slate-800" />
          <div className="h-5 w-16 rounded bg-slate-800" />
        </div>
      </div>
    ))}
  </div>
);

export const RepoDetailSkeleton = () => (
  <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
    <div className="h-4 w-32 animate-pulse rounded bg-slate-800" />
    <div className="animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
      <div className="h-7 w-1/3 rounded bg-slate-800" />
      <div className="mt-3 h-4 w-2/3 rounded bg-slate-800/80" />
      <div className="mt-4 flex gap-2">
        <div className="h-6 w-20 rounded bg-slate-800" />
        <div className="h-6 w-14 rounded bg-slate-800" />
      </div>
    </div>
    <div className="animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
      <div className="h-5 w-32 rounded bg-slate-800" />
      <div className="mt-4 h-4 w-full rounded bg-slate-800/80" />
      <div className="mt-2 h-4 w-5/6 rounded bg-slate-800/80" />
    </div>
  </div>
);

export const PracticeSkeleton = () => (
  <div className="space-y-5">
    <div className="animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
      <div className="flex gap-2">
        <div className="h-6 w-28 rounded bg-slate-800" />
        <div className="h-6 w-28 rounded bg-slate-800" />
      </div>
      <div className="mt-3 h-5 w-3/4 rounded bg-slate-800/80" />
    </div>
    <div className="grid gap-5 md:grid-cols-2">
      <div className="h-32 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60 p-5" />
      <div className="h-32 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60 p-5" />
    </div>
    <div className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60 p-6" />
  </div>
);
