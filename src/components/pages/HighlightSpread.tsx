import React, { useMemo, useState } from 'react';
import { PassportData } from '../../types/passport';
import { generateHeatmapMatrix } from '../../utils/exportUtils';
import { EditableText, useInlineEdit } from '../InlineEditContext';

interface HighlightProps {
  data: PassportData;
  isMobile?: boolean;
}

export const HighlightLeftPage: React.FC<HighlightProps> = ({ data, isMobile = false }) => {
  const { patchData } = useInlineEdit();
  const { highlight, colors } = data;
  const setHighlightField = (field: keyof PassportData['highlight'], value: string) => {
    patchData((prev) => ({
      ...prev,
      highlight: { ...prev.highlight, [field]: value },
    }));
  };

  return (
    <div
      className={`relative w-full h-full select-none overflow-hidden ${
        isMobile ? 'rounded-[14px]' : 'rounded-l-[12px] rounded-r-[2px]'
      }`}
      style={{ backgroundColor: colors.highlightBg, color: colors.highlightText }}
    >
      {/* Cotton fiber grain */}
      <div className="absolute inset-0 paper-grain-overlay opacity-25 mix-blend-multiply pointer-events-none" />

      {/* Subtle warm radial light */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 22% 18%, rgba(255,255,255,0.12) 0%, transparent 55%)',
        }}
      />

      {/* Spine gutter */}
      {!isMobile && (
        <div
          className="absolute inset-y-0 right-0 w-10 pointer-events-none"
          style={{
            background:
              'linear-gradient(270deg, rgba(0,0,0,0.24) 0%, rgba(0,0,0,0.08) 45%, rgba(0,0,0,0) 100%)',
          }}
        />
      )}

      <div className={`relative z-10 h-full flex flex-col justify-between p-8 ${isMobile ? 'px-7' : 'pr-10'}`}>
        {/* Eyebrow */}
        <div className="flex items-center justify-between border-b border-current/20 pb-3">
          <EditableText
            value={highlight.eyebrow}
            onSave={(v) => setHighlightField('eyebrow', v)}
            className="font-mono text-[10px] tracking-[0.2em] uppercase opacity-85"
          />
          <span className="font-mono text-[10px] opacity-75 tabular-nums">{data.cover.year}</span>
        </div>

        {/* Huge hero number */}
        <div className="my-auto space-y-3">
          <EditableText
            as="div"
            value={highlight.heroNumber}
            onSave={(v) => setHighlightField('heroNumber', v)}
            className="font-serif font-bold text-[84px] leading-[0.9] tracking-[-0.03em] tabular-nums block"
            style={{ color: colors.highlightAccent }}
          />
          <EditableText
            as="p"
            value={highlight.heroUnit}
            onSave={(v) => setHighlightField('heroUnit', v)}
            className="font-display font-semibold text-[21px] leading-snug tracking-[-0.01em] block"
          />
          <div className="h-px w-14 bg-current/35 my-3" />
          <EditableText
            as="h3"
            multiline
            value={highlight.headline}
            onSave={(v) => setHighlightField('headline', v)}
            className="font-serif italic text-[20px] leading-[1.28] block"
            style={{ textWrap: 'balance' }}
          />
          <EditableText
            as="p"
            multiline
            value={highlight.story}
            onSave={(v) => setHighlightField('story', v)}
            className="font-display text-[13px] leading-[1.58] opacity-88 max-w-[310px] block"
          />
        </div>

        {/* Three quiet comparative stats */}
        <div className="grid grid-cols-3 gap-3 pt-4 border-t border-current/20">
          {highlight.metrics.slice(0, 3).map((m, idx) => (
            <div key={idx} className="space-y-0.5">
              <EditableText
                as="div"
                value={m.value}
                onSave={(v) =>
                  patchData((prev) => ({
                    ...prev,
                    highlight: {
                      ...prev.highlight,
                      metrics: prev.highlight.metrics.map((item, i) =>
                        i === idx ? { ...item, value: v } : item
                      ),
                    },
                  }))
                }
                className="font-mono font-semibold text-[22px] leading-none tabular-nums block"
                style={{ color: colors.highlightAccent }}
              />
              <EditableText
                as="div"
                value={m.label}
                onSave={(v) =>
                  patchData((prev) => ({
                    ...prev,
                    highlight: {
                      ...prev.highlight,
                      metrics: prev.highlight.metrics.map((item, i) =>
                        i === idx ? { ...item, label: v } : item
                      ),
                    },
                  }))
                }
                className="font-mono text-[9px] tracking-[0.1em] uppercase opacity-80 truncate block"
              />
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-2 font-mono text-[9px] opacity-60 tabular-nums">
          <span>Annual Index</span>
          <span>03</span>
        </div>
      </div>
    </div>
  );
};

export const HighlightRightPage: React.FC<HighlightProps> = ({ data, isMobile = false }) => {
  const { patchData, isEditMode } = useInlineEdit();
  const { highlight, colors } = data;
  const [postcardErr, setPostcardErr] = useState(false);
  const setHighlightField = (field: keyof PassportData['highlight'], value: string) => {
    patchData((prev) => ({
      ...prev,
      highlight: { ...prev.highlight, [field]: value },
    }));
  };

  const matrix = useMemo(
    () => generateHeatmapMatrix(highlight.heatmapSeed, highlight.heatmapDensity),
    [highlight.heatmapSeed, highlight.heatmapDensity]
  );

  const levelOpacity = [0.12, 0.34, 0.56, 0.8, 1];
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

  return (
    <div
      className={`relative w-full h-full select-none overflow-visible ${
        isMobile ? 'rounded-[14px]' : 'rounded-r-[12px] rounded-l-[2px]'
      }`}
      style={{ backgroundColor: colors.highlightBg, color: colors.highlightText }}
    >
      {/* Clipped background surface */}
      <div
        className={`absolute inset-0 overflow-hidden pointer-events-none ${
          isMobile ? 'rounded-[14px]' : 'rounded-r-[12px]'
        }`}
      >
        <div className="absolute inset-0 paper-grain-overlay opacity-25 mix-blend-multiply" />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(145deg, rgba(0,0,0,0.06) 0%, rgba(255,255,255,0.04) 55%, rgba(0,0,0,0.12) 100%)',
          }}
        />
        {!isMobile && (
          <div
            className="absolute inset-y-0 left-0 w-10"
            style={{
              background:
                'linear-gradient(90deg, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.06) 45%, rgba(0,0,0,0) 100%)',
            }}
          />
        )}
      </div>

      {/* Peeking tactile sunset postcard sticking out from top-right edge */}
      <div
        aria-hidden={!isEditMode}
        className={`absolute bg-[#FAF4E8] p-1.5 pb-4 rounded-[3px] shadow-[0_10px_22px_rgba(12,18,16,0.34)] border border-black/10 z-20 ${
          isEditMode ? 'pointer-events-auto' : 'pointer-events-none'
        } ${
          isMobile
            ? 'right-[12px] -top-[16px] w-[112px]'
            : '-right-[42px] -top-[20px] w-[144px]'
        }`}
        style={{ transform: isMobile ? 'rotate(5deg)' : 'rotate(7deg)' }}
      >
        <div className="w-full aspect-[4/3] overflow-hidden bg-[#2D3B4F]">
          {!postcardErr && highlight.postcardUrl ? (
            <img
              src={highlight.postcardUrl}
              alt={highlight.postcardLabel}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setPostcardErr(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#F2A65A] via-[#D96B43] to-[#273859]" />
          )}
        </div>
        <EditableText
          as="p"
          value={highlight.postcardLabel}
          onSave={(v) => setHighlightField('postcardLabel', v)}
          className="font-serif italic text-[8.5px] text-[#2A3342] text-center mt-1 truncate block"
        />
      </div>

      {/* Main right page content */}
      <div className={`relative z-10 h-full flex flex-col justify-between p-8 ${isMobile ? 'px-7 pt-9' : 'pl-10 pr-8'}`}>
        <div className={isMobile ? 'pr-[116px]' : 'pr-[86px]'}>
          <p className="font-mono text-[9.5px] tracking-[0.18em] uppercase opacity-85">
            Page 04 · Intensity
          </p>
          <EditableText
            as="h3"
            value={highlight.heatmapTitle}
            onSave={(v) => setHighlightField('heatmapTitle', v)}
            className="font-display font-bold text-[22px] leading-tight mt-0.5 block"
          />
        </div>

        {/* Heatmap ledger */}
        <div
          role="img"
          aria-label={`${highlight.heatmapTitle}, density ${Math.round(highlight.heatmapDensity * 100)}%, ${highlight.peakDayLabel}`}
          className="my-auto space-y-3 bg-black/14 p-4 rounded-[6px] border border-white/14"
        >
          <div className="flex items-center justify-between font-mono text-[8.5px] tracking-[0.06em] opacity-75">
            {months.filter((_, i) => i % 2 === 0).map((m) => (
              <span key={m}>{m}</span>
            ))}
          </div>

          <div className="grid grid-cols-[repeat(26,minmax(0,1fr))] gap-[3px]">
            {matrix.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-[3px]">
                {week.map((level, di) => (
                  <span
                    key={`${wi}-${di}`}
                    className="w-full aspect-square rounded-[1.5px]"
                    style={{
                      backgroundColor:
                        level === 0 ? 'rgba(255,255,255,0.14)' : colors.highlightAccent,
                      opacity: level === 0 ? 1 : levelOpacity[level],
                    }}
                  />
                ))}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-1.5 font-mono text-[9px] opacity-85">
            <span>Less</span>
            <div className="flex items-center gap-1">
              {[0, 1, 2, 3, 4].map((lv) => (
                <span
                  key={lv}
                  className="w-2.5 h-2.5 rounded-[1.5px] inline-block"
                  style={{
                    backgroundColor: lv === 0 ? 'rgba(255,255,255,0.14)' : colors.highlightAccent,
                    opacity: lv === 0 ? 1 : levelOpacity[lv],
                  }}
                />
              ))}
            </div>
            <span>More</span>
          </div>
        </div>

        {/* Peak callout & caption */}
        <div className="space-y-3">
          <div className="flex items-center justify-between border-t border-b border-current/22 py-2.5">
            <span className="font-mono text-[10px] tracking-[0.12em] uppercase opacity-80">
              High-Water Mark
            </span>
            <EditableText
              value={highlight.peakDayLabel}
              onSave={(v) => setHighlightField('peakDayLabel', v)}
              className="font-mono font-semibold text-[11.5px] tabular-nums text-right"
              style={{ color: colors.highlightAccent }}
            />
          </div>
          <EditableText
            as="p"
            multiline
            value={highlight.heatmapCaption}
            onSave={(v) => setHighlightField('heatmapCaption', v)}
            className="font-display text-[12px] leading-relaxed opacity-85 block"
          />
        </div>

        <div className="flex items-center justify-between pt-2 font-mono text-[9px] opacity-60 tabular-nums">
          <EditableText
            value={highlight.postcardStamp}
            onSave={(v) => setHighlightField('postcardStamp', v)}
          />
          <span>04</span>
        </div>
      </div>
    </div>
  );
};
