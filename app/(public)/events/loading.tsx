export default function EventsLoading() {
  return (
    <div role="status" aria-label="Loading events" className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <span className="sr-only">Loading events…</span>
      <div aria-hidden="true" className="space-y-10 motion-safe:animate-pulse">
        {/* Hero skeleton */}
        <div className="grid items-center gap-8 lg:grid-cols-[0.85fr_1.5fr]">
          <div className="space-y-5">
            <div className="h-20 w-48 rounded-lg bg-slate-200" />
            <div className="h-24 rounded-lg bg-slate-100" />
            <div className="h-12 w-48 rounded-full bg-slate-200" />
          </div>
          <div className="grid grid-cols-6 gap-3">
            {[1, 2, 3, 4, 5].map((item) => (
              <div
                key={item}
                className={`${item < 4 ? "col-span-2" : "col-span-3"} h-36 rounded-full bg-slate-100 sm:h-44`}
              />
            ))}
          </div>
        </div>

        {/* Calendar header + jump bar skeleton */}
        <div className="space-y-6 border-t border-slate-200 pt-10">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2.5">
              <div className="h-9 w-56 rounded-lg bg-slate-200" />
              <div className="h-5 w-80 max-w-full rounded bg-slate-100" />
            </div>
            <div className="h-12 w-64 rounded-full bg-slate-100" />
          </div>

          {/* Filter bar skeleton */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap gap-3">
              <div className="h-11 w-full max-w-sm rounded-xl bg-slate-200" />
              <div className="h-11 w-40 rounded-xl bg-slate-200" />
            </div>
          </div>

          {/* Upcoming horizontal card skeleton */}
          <div className="space-y-4">
            <div className="h-7 w-48 rounded bg-slate-200" />
            <div className="grid overflow-hidden rounded-2xl border border-slate-200 lg:grid-cols-[0.85fr_1.15fr]">
              <div className="h-60 bg-slate-200 lg:h-full" />
              <div className="space-y-4 bg-white p-6">
                <div className="flex gap-2">
                  <div className="h-6 w-24 rounded-full bg-slate-100" />
                  <div className="h-6 w-20 rounded-full bg-slate-100" />
                </div>
                <div className="h-8 w-3/4 rounded bg-slate-200" />
                <div className="h-12 w-full rounded bg-slate-100" />
                <div className="h-11 w-44 rounded-full bg-slate-200" />
              </div>
            </div>
          </div>

          {/* Past events 3-column grid skeleton */}
          <div className="space-y-4 border-t border-slate-200 pt-8">
            <div className="h-7 w-36 rounded bg-slate-200" />
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div key={item} className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                  <div className="aspect-[16/10] w-full bg-slate-200" />
                  <div className="space-y-3 p-5">
                    <div className="h-5 w-24 rounded-full bg-slate-200" />
                    <div className="h-6 w-4/5 rounded bg-slate-200" />
                    <div className="h-10 w-full rounded bg-slate-100" />
                    <div className="h-10 w-32 rounded-full bg-slate-200" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
