import React, { useState } from 'react';
import { PassportData } from '../../types/passport';

interface SummaryProps {
  data: PassportData;
  isMobile?: boolean;
}

export const SummaryLeftPage: React.FC<SummaryProps> = ({ data, isMobile = false }) => {
  const { summary, highlight } = data;
  const [imgErr, setImgErr] = useState(false);

  return (
    <div
      className={`relative w-full h-full bg-[#FBF7EE] text-[#17202C] select-none overflow-hidden ${
        isMobile ? 'rounded-[14px]' : 'rounded-l-[12px] rounded-r-[2px]'
      }`}
    >
      <div className="absolute inset-0 paper-grain-overlay opacity-45 mix-blend-multiply pointer-events-none" />

      {/* Spine gutter */}
      {!isMobile && (
        <div
          className="absolute inset-y-0 right-0 w-10 pointer-events-none"
          style={{
            background:
              'linear-gradient(270deg, rgba(16,24,38,0.18) 0%, rgba(16,24,38,0.06) 45%, rgba(16,24,38,0) 100%)',
          }}
        />
      )}

      <div className={`relative z-10 h-full flex flex-col justify-between p-7 ${isMobile ? 'px-6' : 'pl-8 pr-10'}`}>
        <div className="border-b border-[#162844]/15 pb-3">
          <p className="font-mono text-[9.5px] tracking-[0.18em] text-[#162844]/55 uppercase">
            {summary.eyebrow}
          </p>
          <h2 className="font-serif font-semibold text-[25px] text-[#162844] leading-tight mt-0.5">
            {summary.title}
          </h2>
        </div>

        {/* Mounted postcard photograph */}
        <div className="relative mx-auto w-[92%] bg-white p-2 pb-5 shadow-[0_6px_16px_rgba(22,30,44,0.14)] border border-[#162844]/10 rotate-[-1deg]">
          <div
            aria-hidden="true"
            className="absolute -top-2.5 right-6 w-12 h-4 bg-[#E6DCB8]/85 shadow-sm"
            style={{ transform: 'rotate(6deg)' }}
          />
          <div className="w-full h-[142px] overflow-hidden bg-[#2C3A4E]">
            {!imgErr && highlight.postcardUrl ? (
              <img
                src={highlight.postcardUrl}
                alt={summary.postcardCaption}
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setImgErr(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#F2A65A] via-[#D96B43] to-[#273859]" />
            )}
          </div>
          <div className="flex items-baseline justify-between gap-2 mt-1.5 px-0.5">
            <span className="font-serif italic text-[10.5px] text-[#243245] truncate">
              {summary.postcardCaption}
            </span>
          </div>
          <p className="font-mono text-[8px] uppercase tracking-[0.12em] text-[#162844]/50 px-0.5 mt-0.5">
            {summary.postcardLocation}
          </p>
        </div>

        {/* Reflection quote */}
        <blockquote className="py-1">
          <p className="font-serif italic text-[14px] leading-[1.48] text-[#1E2C40]">
            “{summary.reflectionQuote}”
          </p>
        </blockquote>

        {/* Takeaways list */}
        <ul className="space-y-1.5 border-t border-[#162844]/12 pt-3">
          {summary.highlights.slice(0, 4).map((line, i) => (
            <li key={i} className="flex items-start gap-2.5 text-[11.5px] text-[#283548] leading-snug">
              <span className="font-mono text-[10px] text-[#A63A2B] shrink-0 mt-0.5 tabular-nums">
                0{i + 1}
              </span>
              <span>{line}</span>
            </li>
          ))}
        </ul>

        <div className="flex items-center justify-between pt-2 font-mono text-[9.5px] text-[#162844]/60 tabular-nums">
          <span>Keepsake Plate</span>
          <span>09</span>
        </div>
      </div>
    </div>
  );
};

export const ExitStampRightPage: React.FC<SummaryProps> = ({ data, isMobile = false }) => {
  const { summary, cover } = data;

  return (
    <div
      className={`relative w-full h-full bg-[#FBF7EE] text-[#17202C] select-none overflow-hidden ${
        isMobile ? 'rounded-r-[14px] rounded-l-[4px]' : 'rounded-r-[12px] rounded-l-[2px]'
      }`}
    >
      {/* Subtle circular sunburst archival line pattern */}
      <div
        className="absolute inset-0 opacity-[0.055] pointer-events-none"
        style={{
          backgroundImage:
            'repeating-radial-gradient(circle at 50% 42%, #162844 0, #162844 1px, transparent 1px, transparent 18px)',
        }}
      />
      <div className="absolute inset-0 paper-grain-overlay opacity-35 mix-blend-multiply pointer-events-none" />

      {/* Spine gutter */}
      {!isMobile && (
        <div
          className="absolute inset-y-0 left-0 w-10 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(16,24,38,0.16) 0%, rgba(16,24,38,0.05) 45%, rgba(16,24,38,0) 100%)',
          }}
        />
      )}

      <div className={`relative z-10 h-full flex flex-col justify-between p-7 ${isMobile ? 'px-6' : 'pl-10 pr-8'}`}>
        {/* Top notebook closing header */}
        <div className="flex items-center justify-between border-b border-[#162844]/18 pb-3 gap-2">
          <div>
            <p className="font-mono text-[9.5px] tracking-[0.2em] text-[#162844]/60 uppercase">
              Final Page · Year Complete
            </p>
            <h3 className="font-display font-bold text-[19px] text-[#162844] leading-tight mt-0.5">
              End of {cover.year} Recap
            </h3>
          </div>
          <span className="font-mono text-[9.5px] text-[#162844]/65 tabular-nums truncate">
            {cover.passportNo}
          </span>
        </div>

        {/* Hero circular closing ink seal */}
        <div className="my-auto flex flex-col items-center justify-center py-4">
          <div
            className="w-[186px] h-[186px] rounded-full flex flex-col items-center justify-center p-4 text-center ink-stamp"
            style={{
              transform: 'rotate(-9deg)',
              border: `4px solid ${summary.exitColor}`,
              boxShadow: `inset 0 0 0 4px #FBF7EE, inset 0 0 0 6px ${summary.exitColor}`,
              color: summary.exitColor,
            }}
          >
            <span className="font-mono text-[9.5px] font-semibold tracking-[0.18em] uppercase">
              {summary.exitPort}
            </span>
            <div
              className="w-full h-px my-2"
              style={{ backgroundColor: `${summary.exitColor}88` }}
            />
            <span className="font-display font-extrabold text-[27px] tracking-[0.06em] leading-none">
              {summary.exitStatus}
            </span>
            <span className="font-mono font-semibold text-[12px] tracking-[0.14em] mt-2 tabular-nums">
              {summary.exitDate}
            </span>
            <div
              className="w-full h-px my-2"
              style={{ backgroundColor: `${summary.exitColor}88` }}
            />
            <span className="font-mono text-[9px] tracking-[0.16em] opacity-90">
              {summary.exitCode}
            </span>
          </div>

          <p className="font-display text-[11.5px] text-[#3B495C] text-center max-w-[260px] mt-5">
            {summary.nextYearNote}
          </p>
        </div>

        {/* Signature line + Notebook archive colophon barcode */}
        <div className="space-y-4">
          <div className="border-b border-[#162844]/35 pb-1 flex items-end justify-between">
            <span className="font-serif italic text-[26px] text-[#162844] leading-none pl-1">
              {summary.signature}
            </span>
            <span className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#162844]/60">
              Author Signature
            </span>
          </div>

          <div className="bg-[#EFE9DC]/92 border border-[#162844]/12 rounded-[4px] px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-mono text-[9.5px] font-semibold tracking-[0.14em] text-[#162844] uppercase truncate">
                {cover.title} · {cover.year}
              </div>
              <div className="font-mono text-[8.5px] tracking-[0.08em] text-[#162844]/60 truncate mt-0.5">
                {cover.ownerName.toUpperCase()} · {cover.issuingOffice}
              </div>
            </div>
            <div className="flex items-end gap-[2px] h-7 shrink-0 opacity-75" aria-hidden="true">
              {[2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1, 2, 1, 2, 1].map((w, idx) => (
                <span
                  key={idx}
                  className="h-full inline-block bg-[#162844]"
                  style={{ width: `${w}px` }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
