/** Shown the instant a tab is clicked, while the next page loads, so navigation never looks frozen. */
export default function Loading() {
  return (
    <div className="mx-auto max-w-[1200px] px-5 pb-20 pt-10 md:px-8" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-3 w-24 rounded" />
      <div className="skeleton mt-4 h-10 w-2/3 max-w-[520px] rounded-lg" />
      <div className="skeleton mt-3 h-4 w-1/2 max-w-[420px] rounded" />
      <div className="skeleton mt-8 h-[92px] rounded-[20px]" />
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="overflow-hidden rounded-[var(--radius-card)] bg-white shadow-soft">
            <div className="skeleton aspect-[4/3]" />
            <div className="space-y-2.5 p-4">
              <div className="skeleton h-3 w-1/3 rounded" />
              <div className="skeleton h-5 w-2/3 rounded" />
              <div className="skeleton h-4 w-1/2 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
