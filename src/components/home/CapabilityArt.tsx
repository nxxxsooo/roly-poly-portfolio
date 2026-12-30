type ArtProps = { className?: string };

export function StatEllipse({ className }: ArtProps) {
  return (
    <svg className={className} viewBox="0 0 280 130" aria-hidden="true" focusable="false" fill="none">
      <path d="M23 70C9 18 101 11 156 16c62 6 108 23 104 54-5 36-100 51-164 43C48 108 24 93 23 70Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M44 32C94 5 221 20 248 45" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function SignInArt({ className }: ArtProps) {
  return (
    <svg className={className} viewBox="0 0 128 128" aria-hidden="true" focusable="false" fill="none">
      <g stroke="currentColor" strokeWidth="1.2" opacity=".25" strokeDasharray="3 5">
        <path d="m31 29 18 20m48-20L80 49M30 99l21-24m49 22L81 76" />
      </g>
      <g fill="var(--mj-field)" stroke="var(--mj-ink)" strokeWidth="1.5">
        <circle cx="28" cy="25" r="5" /><circle cx="100" cy="25" r="5" />
        <circle cx="27" cy="102" r="5" /><circle cx="103" cy="101" r="5" />
      </g>
      <g stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="46" cy="62" r="13" />
        <circle cx="43" cy="59" r="3" fill="var(--mj-field)" stroke="none" />
        <path d="M59 62h38v12H85v-7H73v-5" />
      </g>
    </svg>
  );
}

/** A qualitative comparison drawing, not measured model-performance data. */
export function ComparisonArt({ className }: ArtProps) {
  return (
    <svg className={className} viewBox="0 0 280 144" aria-hidden="true" focusable="false" fill="none">
      <defs>
        <linearGradient id="bento-comparison-fill" x1="0" y1="50" x2="0" y2="126" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--mj-field)" stopOpacity=".2" /><stop offset="1" stopColor="var(--mj-field)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g stroke="currentColor" opacity=".12" strokeDasharray="3 5"><path d="M24 60h232M24 92h232" /></g>
      <path d="M24 124h232" stroke="currentColor" opacity=".3" />
      <path d="M24 115c36 0 36-40 76-32s49-21 78-18 44-20 78-14v73H24Z" fill="url(#bento-comparison-fill)" />
      <path d="M24 115c36 0 36-40 76-32s49-21 78-18 44-20 78-14" stroke="var(--mj-field-deep)" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M24 102c32 4 40 10 67-5s34-5 65-22 58-11 100-38" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <g fontSize="11" fontWeight="600" fill="currentColor">
        <circle cx="35" cy="18" r="3" /><text x="45" y="22">Quality</text>
        <circle cx="116" cy="18" r="3" fill="var(--mj-field-deep)" /><text x="126" y="22">Cost</text>
      </g>
    </svg>
  );
}

export function WorkflowIcon({ className }: ArtProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="6" height="6" rx="2" /><rect x="15" y="15" width="6" height="6" rx="2" />
      <path d="M9 6h6a3 3 0 0 1 3 3v6M6 9v6a3 3 0 0 0 3 3h6" />
      <circle cx="18" cy="6" r="2" fill="var(--mj-field)" stroke="none" />
    </svg>
  );
}

export function ConversationIcon({ className }: ArtProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 11a8 8 0 0 1-8 8H5l-3 3v-9a9 9 0 1 1 18-2Z" />
      <path d="M7 9h10M7 13h6" /><circle cx="17" cy="17" r="3" fill="var(--mj-field)" stroke="var(--mj-surface)" />
    </svg>
  );
}

export function FlowArt({ className }: ArtProps) {
  return (
    <svg className={className} viewBox="0 0 244 310" aria-hidden="true" focusable="false" fill="none">
      <defs><marker id="bento-flow-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="m0 0 6 3-6 3" fill="var(--mj-field-deep)" /></marker></defs>
      <g stroke="var(--mj-field-deep)" strokeWidth="1.5" markerEnd="url(#bento-flow-arrow)">
        <path d="M105 48h30M105 112h30M105 176h30" />
        <path d="M207 48h13q6 0 6 6v172q0 8-8 8h-76v15" />
      </g>
      <path d="M207 112h19M207 176h19" stroke="var(--mj-field-deep)" strokeWidth="1.5" />
      <g fill="var(--mj-field-deep)"><circle cx="226" cy="112" r="2" /><circle cx="226" cy="176" r="2" /></g>
      <g fill="var(--mj-surface)" stroke="var(--mj-line-strong)">
        <rect x="14" y="30" width="91" height="36" rx="8" /><rect x="137" y="30" width="70" height="36" rx="8" />
        <rect x="14" y="94" width="91" height="36" rx="8" /><rect x="137" y="94" width="70" height="36" rx="8" />
        <rect x="14" y="158" width="91" height="36" rx="8" /><rect x="137" y="158" width="70" height="36" rx="8" />
        <rect x="66" y="252" width="142" height="42" rx="10" fill="var(--mj-cream)" stroke="var(--mj-field-deep)" />
      </g>
      <g textAnchor="middle" dominantBaseline="middle" fill="var(--mj-text)" fontSize="12" fontWeight="600">
        <text x="59" y="49">Workflows</text><text x="172" y="49">Skills</text>
        <text x="59" y="113">Systems</text><text x="172" y="113">MCP</text>
        <text x="59" y="177">Interfaces</text><text x="172" y="177">API docs</text>
        <text x="137" y="274">Shared data</text>
      </g>
    </svg>
  );
}
