import React from 'react';

interface CuttingMatBackgroundProps {
  matColor: string;
}

const HORIZONTAL_NUMS = Array.from({ length: 24 }, (_, i) => i + 1);
const VERTICAL_NUMS = Array.from({ length: 15 }, (_, i) => i + 1);

export const CuttingMatBackground: React.FC<CuttingMatBackgroundProps> = React.memo(
  ({ matColor }) => {
    return (
      <div
        className="fixed inset-0 overflow-hidden pointer-events-none select-none"
        style={{ backgroundColor: matColor, contain: 'strict' }}
        aria-hidden="true"
      >
        {/* Fine architectural grid overlay */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `
              linear-gradient(to right, rgba(232, 245, 235, 0.16) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(232, 245, 235, 0.16) 1px, transparent 1px),
              linear-gradient(to right, rgba(232, 245, 235, 0.06) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(232, 245, 235, 0.06) 1px, transparent 1px)
            `,
            backgroundSize: '88px 88px, 88px 88px, 22px 22px, 22px 22px',
            backgroundPosition: 'center center',
          }}
        />

        {/* Matte vinyl surface lighting vignette */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 85% 80% at 46% 42%, rgba(255,248,225,0.11) 0%, rgba(12,26,18,0.08) 58%, rgba(6,16,11,0.44) 100%)',
          }}
        />

        {/* Outer crisp printed mat border */}
        <div className="absolute inset-2.5 sm:inset-5 border border-[#e6f3e8]/30 rounded-[6px]" />
        <div className="absolute inset-[14px] sm:inset-[26px] border border-[#e6f3e8]/12" />

        {/* Top ruler numbers */}
        <div className="hidden sm:flex absolute top-6 left-10 right-10 justify-between font-mono text-[10px] tracking-wider text-[#e8f5eb]/50 tabular-nums">
          {HORIZONTAL_NUMS.map((n) => (
            <div key={`top-${n}`} className="flex flex-col items-center gap-0.5">
              <span className="w-px h-1.5 bg-[#e8f5eb]/35" />
              <span>{String(n).padStart(2, '0')}</span>
            </div>
          ))}
        </div>

        {/* Bottom ruler numbers */}
        <div className="hidden sm:flex absolute bottom-6 left-10 right-10 justify-between font-mono text-[10px] tracking-wider text-[#e8f5eb]/45 tabular-nums">
          {HORIZONTAL_NUMS.map((n) => (
            <div key={`bot-${n}`} className="flex flex-col items-center gap-0.5">
              <span>{String(n).padStart(2, '0')}</span>
              <span className="w-px h-1.5 bg-[#e8f5eb]/35" />
            </div>
          ))}
        </div>

        {/* Left ruler numbers */}
        <div className="hidden md:flex absolute left-6 top-14 bottom-14 flex-col justify-between font-mono text-[10px] text-[#e8f5eb]/45 tabular-nums">
          {VERTICAL_NUMS.map((n) => (
            <div key={`left-${n}`} className="flex items-center gap-1">
              <span className="h-px w-1.5 bg-[#e8f5eb]/35" />
              <span>{n}</span>
            </div>
          ))}
        </div>

        {/* Right ruler numbers */}
        <div className="hidden md:flex absolute right-6 top-14 bottom-14 flex-col justify-between font-mono text-[10px] text-[#e8f5eb]/45 tabular-nums">
          {VERTICAL_NUMS.map((n) => (
            <div key={`right-${n}`} className="flex items-center gap-1">
              <span>{n}</span>
              <span className="h-px w-1.5 bg-[#e8f5eb]/35" />
            </div>
          ))}
        </div>

        {/* Subtle mobile edge tick ruler */}
        <div className="flex sm:hidden absolute top-3.5 left-6 right-6 justify-between opacity-35">
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className={`w-px bg-[#e8f5eb] ${i % 3 === 0 ? 'h-2.5' : 'h-1.5'}`} />
          ))}
        </div>
        <div className="flex sm:hidden absolute bottom-3.5 left-6 right-6 justify-between opacity-30">
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className={`w-px bg-[#e8f5eb] ${i % 3 === 0 ? 'h-2.5' : 'h-1.5'}`} />
          ))}
        </div>

        {/* Architectural angle guides */}
        <svg
          className="hidden sm:block absolute inset-0 w-full h-full opacity-[0.14]"
          preserveAspectRatio="none"
        >
          <line x1="6%" y1="94%" x2="20%" y2="70%" stroke="#e8f5eb" strokeWidth="1" strokeDasharray="6 6" />
          <line x1="6%" y1="94%" x2="28%" y2="82%" stroke="#e8f5eb" strokeWidth="1" strokeDasharray="4 6" />
          <line x1="94%" y1="94%" x2="80%" y2="70%" stroke="#e8f5eb" strokeWidth="1" strokeDasharray="6 6" />
        </svg>

        {/* Cutting mat spec print */}
        <div className="hidden lg:flex items-center gap-4 absolute bottom-11 left-12 font-mono text-[9.5px] tracking-[0.2em] text-[#e8f5eb]/42 uppercase">
          <span>Self-Healing Mat · A2</span>
          <span>·</span>
          <span>Grid 10mm</span>
          <span>·</span>
          <span>45° / 60°</span>
        </div>

        {/* Soft warm afternoon sunbeam patch */}
        <div
          className="sun-patch absolute -top-24 -left-20 w-[68vw] h-[68vh] rounded-full blur-2xl sm:blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 241, 198, 0.28) 0%, rgba(255, 232, 175, 0.08) 52%, transparent 75%)',
          }}
        />

        {/* Animated dappled tree leaf shadow canopy layer A */}
        <svg
          className="leaf-shadow-a absolute -inset-[8%] w-[116%] h-[116%] opacity-[0.30] blur-[10px] sm:blur-[14px]"
          viewBox="0 0 1200 800"
          preserveAspectRatio="xMidYMid slice"
        >
          <g fill="#07150d">
            <path d="M-40,20 C120,-30 290,40 340,145 C220,165 80,150 -40,90 Z" />
            <ellipse cx="145" cy="115" rx="95" ry="38" transform="rotate(28 145 115)" />
            <ellipse cx="265" cy="195" rx="110" ry="32" transform="rotate(34 265 195)" />
            <ellipse cx="95" cy="240" rx="88" ry="28" transform="rotate(14 95 240)" />
            <ellipse cx="215" cy="310" rx="74" ry="24" transform="rotate(-18 215 310)" />
            <path d="M980,-20 C1120,20 1260,110 1240,260 C1120,240 1000,150 930,40 Z" />
            <ellipse cx="1030" cy="145" rx="125" ry="36" transform="rotate(-32 1030 145)" />
            <ellipse cx="1125" cy="280" rx="108" ry="34" transform="rotate(-16 1125 280)" />
            <ellipse cx="940" cy="255" rx="82" ry="25" transform="rotate(-42 940 255)" />
            <path d="M780,680 C940,620 1120,650 1240,760 L1240,860 L780,860 Z" />
            <ellipse cx="965" cy="670" rx="98" ry="28" transform="rotate(22 965 670)" />
          </g>
        </svg>

        {/* Secondary soft shadow layer (desktop/tablet only to save mobile GPU budget) */}
        <svg
          className="hidden sm:block leaf-shadow-b absolute -inset-[8%] w-[116%] h-[116%] opacity-[0.20] blur-[18px]"
          viewBox="0 0 1200 800"
          preserveAspectRatio="xMidYMid slice"
        >
          <g fill="#041009">
            <ellipse cx="420" cy="60" rx="150" ry="38" transform="rotate(18 420 60)" />
            <ellipse cx="480" cy="130" rx="95" ry="28" transform="rotate(36 480 130)" />
            <ellipse cx="60" cy="520" rx="135" ry="42" transform="rotate(-24 60 520)" />
            <ellipse cx="185" cy="605" rx="108" ry="30" transform="rotate(-8 185 605)" />
            <ellipse cx="115" cy="705" rx="122" ry="34" transform="rotate(14 115 705)" />
            <ellipse cx="835" cy="40" rx="120" ry="30" transform="rotate(-22 835 40)" />
            <ellipse cx="1145" cy="500" rx="115" ry="35" transform="rotate(26 1145 500)" />
          </g>
        </svg>
      </div>
    );
  }
);

CuttingMatBackground.displayName = 'CuttingMatBackground';
