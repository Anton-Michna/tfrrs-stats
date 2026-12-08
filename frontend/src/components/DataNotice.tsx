// Dates match the earliest and latest meets in the database
// (first result 2005-09-16, last 2026-10-03).
export const DATA_NOTICE =
  "The data shown here contains all TFRRS results from September 2005 to October 3, 2026. TFRRS has since changed its terms of service, which is why no newer results have been added.";

/** Prominent version of the data notice, for the top of the home page. */
export function DataNoticeBanner() {
  return (
    <div className="sb-panel mb-10 flex items-start gap-3 border-gold/50 px-5 py-4 text-left">
      <span className="mt-0.5 font-display text-sm font-bold tracking-wide text-gold uppercase">
        Note
      </span>
      <p className="text-sm text-ink/80">{DATA_NOTICE}</p>
    </div>
  );
}

/** Small version of the data notice, for page footers. */
export function DataNoticeFooter() {
  return <p className="mb-2 text-sm text-ink/50">{DATA_NOTICE}</p>;
}
