'use client';

export function ArcadeLogo() {
  return (
    <div className="flex flex-col items-center select-none">
      <svg
        viewBox="0 0 360 104"
        className="w-[270px] sm:w-[340px] h-auto"
        role="img"
        aria-label="VIPER '84"
      >
        <defs>
          <filter id="pixel-shadow" x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow dx="0" dy="4" stdDeviation="0" floodColor="#07110B" />
          </filter>
        </defs>

        {/* Retro pixel snake crest framing the top */}
        <g aria-hidden="true">
          <rect x="64" y="10" width="12" height="10" fill="#15803D" />
          <rect x="78" y="10" width="14" height="10" fill="#22C55E" />
          <rect x="94" y="10" width="16" height="10" fill="#34D399" />
          <rect x="112" y="10" width="120" height="10" fill="#4ADE80" />
          <rect x="112" y="10" width="120" height="3" fill="#BBF7D0" />
          {/* Snake head on right side of crest */}
          <rect x="234" y="8" width="22" height="14" fill="#4ADE80" />
          <rect x="234" y="8" width="22" height="3" fill="#BBF7D0" />
          <rect x="248" y="11" width="4" height="4" fill="#0B0E0D" />
          {/* Forked tongue */}
          <rect x="256" y="14" width="10" height="2" fill="#F43F5E" />
          <rect x="266" y="12" width="4" height="2" fill="#F43F5E" />
          <rect x="266" y="16" width="4" height="2" fill="#F43F5E" />
          {/* Pixel apple ahead */}
          <rect x="282" y="10" width="12" height="10" fill="#F43F5E" />
          <rect x="284" y="8" width="8" height="2" fill="#F43F5E" />
          <rect x="284" y="11" width="3" height="3" fill="#FDA4AF" />
          <rect x="287" y="5" width="2" height="3" fill="#B45309" />
          <rect x="289" y="5" width="4" height="2" fill="#4ADE80" />
        </g>

        {/* Main display title lockup */}
        <g filter="url(#pixel-shadow)">
          <text
            x="180"
            y="72"
            textAnchor="middle"
            fill="#ECF4E8"
            stroke="#14532D"
            strokeWidth="5"
            style={{
              fontFamily: 'var(--font-arcade), monospace',
              fontSize: '46px',
              fontWeight: 700,
              letterSpacing: '0.06em',
              paintOrder: 'stroke fill',
            }}
          >
            VIPER &apos;84
          </text>
        </g>

        {/* Accent rule */}
        <rect x="44" y="88" width="272" height="3" fill="#2B3831" />
        <rect x="128" y="88" width="104" height="3" fill="#FBBF24" />
      </svg>
    </div>
  );
}
