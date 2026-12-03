import React from 'react';

interface PlakaraLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  showTagline?: boolean;
  animated?: boolean;
  theme?: 'dark' | 'light';
  className?: string;
}

/**
 * Custom SVG Glyph: Aerodynamic Wide 'A' with Phone Handset Resting on Top & Integrated Call Elements
 * Features:
 * - Prominent Phone Handset (Ahize) perched right above the apex of the 'A'
 * - Acoustic ringing broadcast waves radiating from the top handset
 * - Slanted aerodynamic 'A' body with harmonious optical balance
 * - Integrated crossbar calling arc and pulse beacon
 * - Lateral ringing/vibration waves
 */
export const PhoneAGlyph: React.FC<{
  className?: string;
  glow?: boolean;
  theme?: 'dark' | 'light';
  style?: React.CSSProperties;
}> = ({ className = 'w-6 h-6', glow = true, theme = 'dark', style }) => (
  <svg
    viewBox="0 0 38 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block shrink-0 align-middle ${className} ${
      glow ? 'drop-shadow-[0_0_10px_rgba(6,182,212,0.85)]' : ''
    }`}
    style={style}
  >
    <defs>
      <linearGradient id="phoneAGradient" x1="4" y1="12" x2="34" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#67e8f9" />
        <stop offset="45%" stopColor="#22d3ee" />
        <stop offset="100%" stopColor="#0284c7" />
      </linearGradient>

      {/* Bold, thick, prominent handset gradient */}
      <linearGradient id="heavyHandsetGrad" x1="8" y1="1" x2="30" y2="10" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38bdf8" />
        <stop offset="50%" stopColor="#67e8f9" />
        <stop offset="100%" stopColor="#0284c7" />
      </linearGradient>

      <linearGradient id="barGrad" x1="12" y1="23" x2="26" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor={theme === 'light' ? '#0f172a' : '#ffffff'} />
        <stop offset="40%" stopColor="#38bdf8" />
        <stop offset="100%" stopColor="#06b6d4" />
      </linearGradient>
    </defs>

    {/* ================= 1. ÇAĞRI SES DALGALARI (En Üst) ================= */}
    <path
      d="M13 1.2C16 0.2 22 0.2 25 1.2"
      stroke="#a5f3fc"
      strokeWidth="1.5"
      strokeLinecap="round"
      opacity="0.95"
    />
    <path
      d="M15 3C17.5 2.2 20.5 2.2 23 3"
      stroke="#67e8f9"
      strokeWidth="1.2"
      strokeLinecap="round"
    />

    {/* ================= 2. BÜYÜK, KALIN VE BELİRGİN AHİZE (A'NIN TEPESİNDE) ================= */}
    {/* Sol Kalın Kulaklık Başlığı (A'nın sol omzuna yaslanan kulaklık) */}
    <rect
      x="8"
      y="3.8"
      width="5.5"
      height="6.2"
      rx="2"
      fill="url(#heavyHandsetGrad)"
      transform="rotate(-28 10.75 6.9)"
    />

    {/* Sağ Kalın Kulaklık Başlığı (A'nın sağ omzuna yaslanan kulaklık) */}
    <rect
      x="24.5"
      y="3.8"
      width="5.5"
      height="6.2"
      rx="2"
      fill="url(#heavyHandsetGrad)"
      transform="rotate(28 27.25 6.9)"
    />

    {/* Ahizenin Gövdesi / Ergonomik Yay (A'nın tepe noktasına tam oturan kalın yay) */}
    <path
      d="M10.5 6.2C14 9.8 24 9.8 27.5 6.2"
      stroke="url(#heavyHandsetGrad)"
      strokeWidth="3.6"
      strokeLinecap="round"
    />

    {/* Kulaklığın kulağa konulan iç çukuru / çaprazlama akustik çizgi */}
    <path
      d="M12.5 6.5L15 8"
      stroke="#020617"
      strokeWidth="1.2"
      strokeLinecap="round"
      opacity="0.6"
    />
    <path
      d="M25.5 6.5L23 8"
      stroke="#020617"
      strokeWidth="1.2"
      strokeLinecap="round"
      opacity="0.6"
    />

    {/* ================= 3. YAN ÇAĞRI / TİTREŞİM YAYLARI ================= */}
    <path
      d="M4 18C2.5 20.5 2.5 24 4 26.5"
      stroke="#38bdf8"
      strokeWidth="1.6"
      strokeLinecap="round"
      opacity="0.85"
    />
    <path
      d="M34 18C35.5 20.5 35.5 24 34 26.5"
      stroke="#38bdf8"
      strokeWidth="1.6"
      strokeLinecap="round"
      opacity="0.85"
    />

    {/* ================= 4. 'A' HARFİ ANA GÖVDESİ ================= */}
    <path
      d="M17 11H21L31 33H26.2L23.8 27H14.2L11.8 33H7L17 11Z"
      fill="url(#phoneAGradient)"
    />

    {/* İç Üçgen Boşluğu */}
    <path
      d="M19 15L15.5 23H22.5L19 15Z"
      fill={theme === 'light' ? '#ffffff' : '#030712'}
    />

    {/* ================= 5. A'NIN İÇİNDEKİ YATAY ÇAPRAZ BAĞLANTI (KÖPRÜ) ================= */}
    <rect
      x="11.8"
      y="23.6"
      width="3"
      height="3.6"
      rx="1"
      fill="url(#barGrad)"
      transform="rotate(-15 13.3 25.4)"
    />
    <rect
      x="23.2"
      y="23.6"
      width="3"
      height="3.6"
      rx="1"
      fill="url(#barGrad)"
      transform="rotate(15 24.7 25.4)"
    />
    <path
      d="M14 25.2C16 26.8 22 26.8 24 25.2"
      stroke={theme === 'light' ? '#0f172a' : '#ffffff'}
      strokeWidth="2.2"
      strokeLinecap="round"
    />

    {/* Merkez Canlı Bağlantı Noktası */}
    <circle cx="19" cy="19" r="1.5" fill="#38bdf8" />
  </svg>
);

export const PlakaraLogo: React.FC<PlakaraLogoProps> = ({
  size = 'md',
  showWordmark = true,
  showTagline = false,
  animated = false,
  theme = 'dark',
  className = ''
}) => {
  // Dimension definitions with refined typographic proportions
  const config = {
    sm: {
      icon: 32,
      fontSize: 'text-base sm:text-lg',
      glyphHeight: 'h-[20px] sm:h-[22px]',
      tagline: 'text-[9px]'
    },
    md: {
      icon: 40,
      fontSize: 'text-lg sm:text-xl',
      glyphHeight: 'h-[23px] sm:h-[27px]',
      tagline: 'text-[10px]'
    },
    lg: {
      icon: 54,
      fontSize: 'text-2xl sm:text-3xl',
      glyphHeight: 'h-8 sm:h-[36px]',
      tagline: 'text-xs'
    },
    xl: {
      icon: 72,
      fontSize: 'text-3xl sm:text-5xl',
      glyphHeight: 'h-10 sm:h-[52px]',
      tagline: 'text-xs sm:text-sm'
    }
  }[size];

  // Theme-sensitive text gradient classes
  const textGradient =
    theme === 'light'
      ? 'bg-gradient-to-b from-slate-950 via-slate-900 to-slate-800 bg-clip-text text-transparent'
      : 'bg-gradient-to-b from-white via-slate-100 to-slate-300 bg-clip-text text-transparent drop-shadow-sm';

  return (
    <div className={`inline-flex items-center gap-2 sm:gap-3 select-none ${className}`}>
      {/* Precision Shield Emblem (Clean, balanced, TR-free) */}
      <div
        className="relative shrink-0 flex items-center justify-center"
        style={{ width: config.icon, height: config.icon }}
      >
        {/* Ambient Backlight Glow */}
        <div
          className={`absolute -inset-1 rounded-2xl bg-gradient-to-tr from-cyan-500/40 via-blue-600/30 to-indigo-600/40 blur-md pointer-events-none ${
            animated ? 'animate-pulse' : ''
          }`}
        />

        {/* Vector SVG Emblem: Shield + Plate + Phone-A Emblem */}
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative w-full h-full drop-shadow-[0_4px_16px_rgba(6,182,212,0.45)]"
        >
          <defs>
            <linearGradient id="shieldBorderGrad" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="35%" stopColor="#06b6d4" />
              <stop offset="70%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>

            <linearGradient id="shieldBgGrad" x1="12" y1="6" x2="52" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="50%" stopColor="#090d16" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>

            <linearGradient id="emblemAGrad" x1="20" y1="18" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#67e8f9" />
              <stop offset="45%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
          </defs>

          {/* Outer Chamfered Automotive Shield Shell */}
          <path
            d="M32 3.5L55 13.5V30.5C55 45 44.8 56.5 32 61C19.2 56.5 9 45 9 30.5V13.5L32 3.5Z"
            fill="url(#shieldBgGrad)"
            stroke="url(#shieldBorderGrad)"
            strokeWidth="2.75"
            strokeLinejoin="round"
          />

          {/* Inner Symmetrical Bevel Frame (Clean, balanced) */}
          <path
            d="M14 19C14 17.34 15.34 16 17 16H47C48.66 16 50 17.34 50 19V39C50 40.66 48.66 42 47 42H17C15.34 42 14 40.66 14 39V19Z"
            fill="#030712"
            stroke="#1e293b"
            strokeWidth="1.5"
          />

          {/* Radiating Sound / Call Waves above the Wide A */}
          <path
            d="M32 18.5C35 18.5 38 19.5 40 21.5"
            stroke="#38bdf8"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.9"
          />
          <path
            d="M32 18.5C29 18.5 26 19.5 24 21.5"
            stroke="#38bdf8"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.9"
          />

          {/* Wide Delta 'A' Body inside the plate */}
          <path
            d="M32 20L23 38H27L29 33.5H35L37 38H41L32 20Z"
            fill="url(#emblemAGrad)"
          />

          {/* Inner triangle cutout of A */}
          <path
            d="M32 24.5L30 30H34L32 24.5Z"
            fill="#030712"
          />

          {/* Horizontal Telephone Receiver Handset (crossbar of A) */}
          <rect
            x="27.5"
            y="29.2"
            width="2.8"
            height="3.6"
            rx="1.2"
            fill="#ffffff"
            transform="rotate(-15 28.9 31)"
          />
          <rect
            x="33.7"
            y="29.2"
            width="2.8"
            height="3.6"
            rx="1.2"
            fill="#ffffff"
            transform="rotate(15 35.1 31)"
          />
          <path
            d="M29.5 31C30.8 32.2 33.2 32.2 34.5 31"
            stroke="#ffffff"
            strokeWidth="1.75"
            strokeLinecap="round"
          />

          {/* Call Connection Pulse */}
          <circle cx="32" cy="48" r="2.5" fill="#38bdf8" />
          <path
            d="M26 49.5C28 51.5 30 52 32 52C34 52 36 51.5 38 49.5"
            stroke="#38bdf8"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Brand Logotype: Sleek, Aerodynamic, Distinctive PLAK[Phone-A]RA */}
      {showWordmark && (
        <div className="flex flex-col text-left">
          <div className="flex items-center leading-none">
            {/* Unified Brand Wordmark Container: Space Grotesk + Bold + Aerodynamic Slant */}
            <div
              className={`flex items-center font-bold ${config.fontSize} font-['Space_Grotesk'] tracking-[0.03em] uppercase transform -skew-x-[5deg] transition-all`}
            >
              {/* "PLAK" */}
              <span className={textGradient}>
                PLAK
              </span>

              {/* Enhanced Phone-A glyph with Telephone Handset Resting on Top */}
              <span className="inline-flex items-center justify-center mx-0.5 text-cyan-400">
                <PhoneAGlyph className={`${config.glyphHeight} w-auto`} glow={animated} theme={theme} />
              </span>

              {/* "RA" */}
              <span className={textGradient}>
                RA
              </span>
            </div>

            {/* Verified luminous calling indicator dot */}
            <span className="ml-1.5 h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#38bdf8] hidden sm:inline-block" />
          </div>

          {showTagline && (
            <span
              className={`text-slate-400 font-medium tracking-wide mt-1 ${config.tagline}`}
            >
              Plaka görünür. Numaran görünmez.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
