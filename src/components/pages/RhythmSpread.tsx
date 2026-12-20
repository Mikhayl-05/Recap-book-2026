import React from 'react';
import { PassportData } from '../../types/passport';
import { EditableText, useInlineEdit } from '../InlineEditContext';

interface RhythmProps {
  data: PassportData;
  isMobile?: boolean;
}

export const RhythmLeftPage: React.FC<RhythmProps> = ({ data, isMobile = false }) => {
  const { patchData } = useInlineEdit();
  const { rhythm, colors } = data;
  const setField = (field: keyof PassportData['rhythm'], value: string) => {
    patchData((prev) => ({
      ...prev,
      rhythm: { ...prev.rhythm, [field]: value },
    }));
  };
  const pts = rhythm.peakHours;
  const maxVal = Math.max(100, ...pts.map((p) => p.value));
  const w = 332;
  const h = 152;
  const padX = 14;
  const padY = 16;

  const coords = pts.map((p, i) => {
    const x = padX + (i / Math.max(1, pts.length - 1)) * (w - padX * 2);
    const y = h - padY - (p.value / maxVal) * (h - padY * 2);
    return { x, y, ...p };
  });

  const linePath = coords
    .map((c, i) => {
      if (i === 0) return `M ${c.x} ${c.y}`;
      const prev = coords[i - 1];
      const cx = (prev.x + c.x) / 2;
      return `C ${cx} ${prev.y}, ${cx} ${c.y}, ${c.x} ${c.y}`;
    })
    .join(' ');

  const areaPath = `${linePath} L ${coords[coords.length - 1]?.x ?? w} ${h - padY} L ${
    coords[0]?.x ?? padX
  } ${h - padY} Z`;

  const peakPoint = coords.reduce((best, cur) => (cur.value > best.value ? cur : best), coords[0]);

  return (
    <div
      className={`relative w-full h-full select-none overflow-hidden ${
        isMobile ? 'rounded-[14px]' : 'rounded-l-[12px] rounded-r-[2px]'
      }`}
      style={{ backgroundColor: colors.rhythmBg, color: colors.rhythmText }}
    >
      {/* Blueprint drafting grid */}
      <div className="absolute inset-0 blueprint-grid opacity-75 pointer-events-none" />
      <div className="absolute inset-0 paper-grain-overlay opacity-15 mix-blend-overlay pointer-events-none" />

      {/* Spine gutter */}
      {!isMobile && (
        <div
          className="absolute inset-y-0 right-0 w-10 pointer-events-none"
          style={{
            background:
              'linear-gradient(270deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0.08) 45%, rgba(0,0,0,0) 100%)',
          }}
        />
      )}

      <div className={`relative z-10 h-full flex flex-col justify-between p-8 ${isMobile ? 'px-6' : 'pr-10'}`}>
        <div className="space-y-1 border-b border-white/16 pb-3">
          <EditableText
            as="p"
            value={rhythm.eyebrow}
            onSave={(v) => setField('eyebrow', v)}
            className="font-mono text-[9.5px] tracking-[0.2em] uppercase opacity-75 block"
          />
          <EditableText
            as="h2"
            value={rhythm.title}
            onSave={(v) => setField('title', v)}
            className="font-display font-bold text-[28px] leading-[1.06] tracking-[-0.02em] block"
          />
          <EditableText
            as="p"
            value={rhythm.subtitle}
            onSave={(v) => setField('subtitle', v)}
            className="font-serif italic text-[13px] opacity-80 block"
          />
        </div>

        {/* Peak hours smooth area chart */}
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <EditableText
              value={rhythm.peakHoursTitle}
              onSave={(v) => setField('peakHoursTitle', v)}
              className="font-mono text-[10px] tracking-[0.14em] uppercase opacity-80"
            />
            <EditableText
              value={rhythm.peakHourNote}
              onSave={(v) => setField('peakHourNote', v)}
              className="font-mono text-[9.5px] tabular-nums text-right"
              style={{ color: colors.rhythmAccent }}
            />
          </div>

          <div className="bg-black/18 border border-white/12 rounded-[6px] p-3">
            <svg viewBox={`0 0 ${w} ${h + 18}`} className="w-full h-auto overflow-visible">
              <defs>
                <linearGradient id="rhythmAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={colors.rhythmAccent} stopOpacity="0.42" />
                  <stop offset="100%" stopColor={colors.rhythmAccent} stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[0.25, 0.5, 0.75].map((t) => (
                <line
                  key={t}
                  x1={padX}
                  x2={w - padX}
                  y1={padY + t * (h - padY * 2)}
                  y2={padY + t * (h - padY * 2)}
                  stroke="rgba(255,255,255,0.1)"
                  strokeDasharray="3 4"
                />
              ))}

              <path d={areaPath} fill="url(#rhythmAreaFill)" />
              <path
                d={linePath}
                fill="none"
                stroke={colors.rhythmAccent}
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {peakPoint && (
                <g>
                  <circle cx={peakPoint.x} cy={peakPoint.y} r="7" fill={colors.rhythmAccent} opacity="0.24" />
                  <circle
                    cx={peakPoint.x}
                    cy={peakPoint.y}
                    r="3.8"
                    fill={colors.rhythmBg}
                    stroke={colors.rhythmAccent}
                    strokeWidth="2.2"
                  />
                </g>
              )}

              {coords.map((c, idx) => (
                <text
                  key={idx}
                  x={c.x}
                  y={h + 10}
                  textAnchor="middle"
                  fill="rgba(241,245,250,0.68)"
                  fontSize="9"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {c.label}
                </text>
              ))}
            </svg>
          </div>
        </div>

        {/* Tactile streak counter box */}
        <div className="border border-white/20 bg-white/6 rounded-[6px] px-4 py-3.5 flex items-center justify-between gap-4">
          <div className="space-y-1 flex-1 min-w-0">
            <EditableText
              as="p"
              value={rhythm.streakLabel}
              onSave={(v) => setField('streakLabel', v)}
              className="font-mono text-[9.5px] tracking-[0.16em] uppercase opacity-75 block"
            />
            <EditableText
              as="p"
              value={rhythm.streakRange}
              onSave={(v) => setField('streakRange', v)}
              className="font-mono text-[10.5px] opacity-70 tabular-nums block"
            />
          </div>
          <div className="text-right shrink-0">
            <EditableText
              value={rhythm.streakValue}
              onSave={(v) => setField('streakValue', v)}
              className="font-serif font-bold text-[44px] leading-none tabular-nums block text-right"
              style={{ color: colors.rhythmAccent }}
            />
            <EditableText
              value={rhythm.streakUnit}
              onSave={(v) => setField('streakUnit', v)}
              className="font-mono text-[9px] uppercase tracking-[0.12em] opacity-80 block text-right"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 font-mono text-[9px] opacity-55 tabular-nums">
          <span>Chronometer Sheet</span>
          <span>07</span>
        </div>
      </div>
    </div>
  );
};

export const RhythmRightPage: React.FC<RhythmProps> = ({ data, isMobile = false }) => {
  const { patchData } = useInlineEdit();
  const { rhythm, colors } = data;
  const maxHours = Math.max(4, ...rhythm.weeklyDays.map((d) => d.hours));
  const totalWeek = rhythm.weeklyDays.reduce((sum, d) => sum + d.hours, 0);
  const avgDay = totalWeek / Math.max(1, rhythm.weeklyDays.length);

  return (
    <div
      className={`relative w-full h-full select-none overflow-hidden ${
        isMobile ? 'rounded-[14px]' : 'rounded-r-[12px] rounded-l-[2px]'
      }`}
      style={{ backgroundColor: colors.rhythmBg, color: colors.rhythmText }}
    >
      <div className="absolute inset-0 blueprint-grid opacity-75 pointer-events-none" />
      <div className="absolute inset-0 paper-grain-overlay opacity-15 mix-blend-overlay pointer-events-none" />

      {/* Spine gutter */}
      {!isMobile && (
        <div
          className="absolute inset-y-0 left-0 w-10 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(0,0,0,0.26) 0%, rgba(0,0,0,0.07) 45%, rgba(0,0,0,0) 100%)',
          }}
        />
      )}

      <div className={`relative z-10 h-full flex flex-col justify-between p-8 ${isMobile ? 'px-6' : 'pl-10 pr-8'}`}>
        <div className="flex items-end justify-between border-b border-white/16 pb-3">
          <div>
            <p className="font-mono text-[9.5px] tracking-[0.18em] uppercase opacity-75">
              Page 08 · Cadence
            </p>
            <EditableText
              as="h3"
              value={rhythm.weeklyTitle}
              onSave={(v) =>
                patchData((prev) => ({
                  ...prev,
                  rhythm: { ...prev.rhythm, weeklyTitle: v },
                }))
              }
              className="font-display font-bold text-[21px] leading-tight mt-0.5 block"
            />
          </div>
          <div className="text-right font-mono tabular-nums">
            <span className="text-[16px] font-semibold block leading-none" style={{ color: colors.rhythmAccent }}>
              {avgDay.toFixed(1)}h
            </span>
            <span className="text-[8.5px] uppercase tracking-[0.1em] opacity-70">avg / day</span>
          </div>
        </div>

        {/* Weekly bar chart */}
        <div className="bg-black/18 border border-white/12 rounded-[6px] px-4 pt-5 pb-3.5">
          <div className="flex items-end justify-between gap-2.5 h-[165px]">
            {rhythm.weeklyDays.map((d) => {
              const pct = Math.max(8, Math.round((d.hours / maxHours) * 100));
              const isPeak = d.hours === Math.max(...rhythm.weeklyDays.map((x) => x.hours));
              return (
                <div key={d.day} className="flex-1 h-full flex flex-col items-center justify-end gap-1.5">
                  <span className="font-mono text-[9.5px] tabular-nums opacity-85">
                    {d.hours.toFixed(1)}
                  </span>
                  <div className="w-full flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-[3px] transition-all duration-300"
                      style={{
                        height: `${pct}%`,
                        backgroundColor: isPeak ? colors.rhythmAccent : 'rgba(241,245,250,0.28)',
                        boxShadow: isPeak ? `0 0 0 1px ${colors.rhythmAccent}` : undefined,
                      }}
                    />
                  </div>
                  <span className="font-mono text-[9px] tracking-[0.06em] opacity-70">{d.day}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Focus distribution lines */}
        <div className="space-y-3">
          <p className="font-mono text-[9.5px] tracking-[0.16em] uppercase opacity-75">
            Time Allocation Breakdown
          </p>
          <div className="space-y-2.5">
            {rhythm.focusHabits.slice(0, 4).map((h, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between text-[12px] gap-2">
                  <EditableText
                    value={h.label}
                    onSave={(v) =>
                      patchData((prev) => ({
                        ...prev,
                        rhythm: {
                          ...prev.rhythm,
                          focusHabits: prev.rhythm.focusHabits.map((item, i) =>
                            i === idx ? { ...item, label: v } : item
                          ),
                        },
                      }))
                    }
                    className="font-display font-medium opacity-95 truncate pr-2"
                  />
                  <span className="inline-flex items-baseline gap-0.5 shrink-0 font-mono text-[10.5px] tabular-nums opacity-85">
                    <EditableText
                      value={`${h.share}`}
                      onSave={(v) => {
                        const num = Math.max(0, Math.min(100, parseInt(v, 10) || 0));
                        patchData((prev) => ({
                          ...prev,
                          rhythm: {
                            ...prev.rhythm,
                            focusHabits: prev.rhythm.focusHabits.map((item, i) =>
                              i === idx ? { ...item, share: num } : item
                            ),
                          },
                        }));
                      }}
                      className="text-right"
                    />
                    <span>%</span>
                  </span>
                </div>
                <div className="h-[5px] w-full bg-white/12 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.max(2, h.share))}%`,
                      backgroundColor: idx === 0 ? colors.rhythmAccent : 'rgba(241,245,250,0.52)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 font-mono text-[9px] opacity-55 tabular-nums">
          <span>Total {totalWeek.toFixed(1)} hrs / typical week</span>
          <span>08</span>
        </div>
      </div>
    </div>
  );
};
