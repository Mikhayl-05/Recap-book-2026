import React from 'react';
import { PassportData, MilestoneItem } from '../../types/passport';
import { EditableText, useInlineEdit } from '../InlineEditContext';

interface MilestonesProps {
  data: PassportData;
  isMobile?: boolean;
}

const PostageStampCard: React.FC<{ item: MilestoneItem; tilt: number }> = ({ item, tilt }) => {
  const { patchData } = useInlineEdit();
  const updateItem = (field: keyof MilestoneItem, value: string) => {
    patchData((prev) => ({
      ...prev,
      milestones: {
        ...prev.milestones,
        items: prev.milestones.items.map((m) =>
          m.id === item.id ? { ...m, [field]: value } : m
        ),
      },
    }));
  };

  return (
    <div
      className="relative flex items-center gap-3.5 bg-[#FFFDF8] p-2.5 pr-3.5 border border-[#162844]/12 shadow-[0_3px_9px_rgba(22,28,36,0.1)]"
      style={{
        transform: `rotate(${tilt}deg)`,
        outline: '2px dotted rgba(22, 40, 68, 0.22)',
        outlineOffset: '3px',
      }}
    >
      {/* Miniature postage stamp icon block */}
      <div
        className="relative w-[62px] h-[72px] shrink-0 flex flex-col items-center justify-between p-1.5 text-white border border-white/40"
        style={{ backgroundColor: item.color }}
      >
        <div className="w-full flex items-center justify-between font-mono text-[8px] opacity-90">
          <span>{item.tag.slice(0, 4)}</span>
          <EditableText
            value={item.stampValue}
            onSave={(v) => updateItem('stampValue', v)}
            className="font-semibold text-right"
          />
        </div>
        <div className="w-7 h-7 rounded-full border border-white/55 flex items-center justify-center font-serif italic text-[11px]">
          {item.date.split(' ')[0]}
        </div>
        <span className="font-mono text-[7px] tracking-[0.12em] opacity-90">
          {item.date.split(' ')[1] || '2026'}
        </span>
      </div>

      {/* Text content */}
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-center justify-between gap-2 font-mono text-[9px] text-[#162844]/60">
          <EditableText value={item.date} onSave={(v) => updateItem('date', v)} />
          <span>·</span>
          <EditableText
            value={item.tag}
            onSave={(v) => updateItem('tag', v)}
            className="uppercase tracking-[0.12em] truncate text-right"
          />
        </div>
        <EditableText
          as="h4"
          value={item.title}
          onSave={(v) => updateItem('title', v)}
          className="font-display font-bold text-[14.5px] text-[#162844] leading-tight block"
        />
        <EditableText
          as="p"
          multiline
          value={item.note}
          onSave={(v) => updateItem('note', v)}
          className="font-serif text-[11.5px] leading-[1.4] text-[#324052] line-clamp-2 block"
        />
      </div>

      {/* Wavy postal cancellation ink line */}
      <svg
        aria-hidden="true"
        viewBox="0 0 60 22"
        className="absolute -right-2 -top-2 w-12 h-5 opacity-25 pointer-events-none ink-stamp"
      >
        <path
          d="M2 5 Q12 1 22 5 T42 5 T58 5 M2 11 Q12 7 22 11 T42 11 T58 11 M2 17 Q12 13 22 17 T42 17 T58 17"
          fill="none"
          stroke="#162844"
          strokeWidth="1.2"
        />
      </svg>
    </div>
  );
};

export const MilestonesLeftPage: React.FC<MilestonesProps> = ({ data, isMobile = false }) => {
  const { patchData } = useInlineEdit();
  const { milestones } = data;
  const leftItems = milestones.items.slice(0, 3);
  const setField = (field: keyof PassportData['milestones'], value: string) => {
    patchData((prev) => ({
      ...prev,
      milestones: { ...prev.milestones, [field]: value },
    }));
  };

  return (
    <div
      className={`relative w-full h-full bg-[#F7F1E3] text-[#17202C] select-none overflow-hidden ${
        isMobile ? 'rounded-[14px]' : 'rounded-l-[12px] rounded-r-[2px]'
      }`}
    >
      <div className="absolute inset-0 paper-grain-overlay opacity-50 mix-blend-multiply pointer-events-none" />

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
        {/* Header */}
        <div className="space-y-1 border-b border-[#162844]/15 pb-3">
          <EditableText
            as="p"
            value={milestones.eyebrow}
            onSave={(v) => setField('eyebrow', v)}
            className="font-mono text-[9.5px] tracking-[0.18em] text-[#A63A2B] uppercase block"
          />
          <EditableText
            as="h2"
            value={milestones.title}
            onSave={(v) => setField('title', v)}
            className="font-serif font-semibold text-[25px] leading-[1.08] text-[#162844] block"
          />
          <EditableText
            as="p"
            value={milestones.subtitle}
            onSave={(v) => setField('subtitle', v)}
            className="font-display text-[12px] text-[#3B495C] block"
          />
        </div>

        {/* Dashed journey line with 3 perforated postage stamp milestones */}
        <div className="relative flex-1 flex flex-col justify-center gap-5 py-3">
          <svg
            aria-hidden="true"
            className="absolute left-8 top-4 bottom-4 w-4 h-[calc(100%-32px)] opacity-35 pointer-events-none"
            preserveAspectRatio="none"
          >
            <line
              x1="8"
              y1="0"
              x2="8"
              y2="100%"
              stroke="#162844"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />
          </svg>
          {leftItems.map((item, idx) => (
            <PostageStampCard key={item.id} item={item} tilt={idx === 1 ? 1.2 : -1.1} />
          ))}
        </div>

        <div className="flex items-center justify-between pt-2 font-mono text-[9px] text-[#162844]/50 tabular-nums">
          <span>Dispatch Log · Part I</span>
          <span>05</span>
        </div>
      </div>
    </div>
  );
};

export const MilestonesRightPage: React.FC<MilestonesProps> = ({ data, isMobile = false }) => {
  const { patchData } = useInlineEdit();
  const { milestones } = data;
  const rightItems = milestones.items.slice(3, 5);
  const setField = (field: keyof PassportData['milestones'], value: string) => {
    patchData((prev) => ({
      ...prev,
      milestones: { ...prev.milestones, [field]: value },
    }));
  };

  return (
    <div
      className={`relative w-full h-full bg-[#F7F1E3] text-[#17202C] select-none overflow-visible ${
        isMobile ? 'rounded-[14px]' : 'rounded-r-[12px] rounded-l-[2px]'
      }`}
    >
      <div
        className={`absolute inset-0 overflow-hidden pointer-events-none ${
          isMobile ? 'rounded-[14px]' : 'rounded-r-[12px]'
        }`}
      >
        <div className="absolute inset-0 paper-grain-overlay opacity-50 mix-blend-multiply" />
        {!isMobile && (
          <div
            className="absolute inset-y-0 left-0 w-10"
            style={{
              background:
                'linear-gradient(90deg, rgba(16,24,38,0.16) 0%, rgba(16,24,38,0.05) 45%, rgba(16,24,38,0) 100%)',
            }}
          />
        )}
      </div>

      {/* Peeking vintage airmail tab on the right edge (tucked nicely on mobile) */}
      <div
        aria-hidden="true"
        className={`absolute px-2.5 py-2 bg-[#1E477A] text-[#FAF5EA] shadow-[0_6px_14px_rgba(14,20,28,0.28)] border border-white/25 z-20 pointer-events-none ${
          isMobile
            ? 'right-5 -top-3 rounded-[4px]'
            : '-right-[22px] bottom-[84px] rounded-r-[4px]'
        }`}
        style={{
          transform: isMobile ? 'rotate(2deg)' : 'rotate(90deg)',
          transformOrigin: 'center center',
        }}
      >
        <span className="font-mono text-[8.5px] font-semibold tracking-[0.2em] whitespace-nowrap">
          PAR AVION · 2026
        </span>
      </div>

      <div className={`relative z-10 h-full flex flex-col justify-between p-7 ${isMobile ? 'px-6' : 'pl-10 pr-8'}`}>
        {/* Top strip */}
        <div className="flex items-center justify-between border-b border-[#162844]/15 pb-3">
          <span className="font-mono text-[9.5px] tracking-[0.18em] text-[#162844]/60 uppercase">
            Page 06 · Continued
          </span>
          <span className="font-mono text-[9.5px] text-[#162844]/55 tabular-nums">
            {milestones.items.length} entries
          </span>
        </div>

        {/* Remaining 2 stamp milestones */}
        <div className="flex flex-col gap-5 py-3">
          {rightItems.map((item, idx) => (
            <PostageStampCard key={item.id} item={item} tilt={idx === 0 ? -0.9 : 1.4} />
          ))}
        </div>

        {/* Fun die-cut comparison badge */}
        <div className="relative mt-auto mb-2 p-4 bg-[#162844] text-[#FBF7EE] rounded-[10px] shadow-[0_8px_18px_rgba(22,40,68,0.2)] flex items-center gap-4 border border-[#E2C173]/30">
          <div className="w-[74px] h-[74px] shrink-0 rounded-full border-2 border-dashed border-[#E2C173] flex flex-col items-center justify-center rotate-[-6deg] px-1">
            <EditableText
              value={milestones.comparisonValue}
              onSave={(v) => setField('comparisonValue', v)}
              className="font-serif font-bold text-[28px] leading-none text-[#E2C173] tabular-nums text-center"
            />
          </div>
          <div className="min-w-0 space-y-1 flex-1">
            <EditableText
              as="p"
              value={milestones.comparisonKicker}
              onSave={(v) => setField('comparisonKicker', v)}
              className="font-mono text-[9px] tracking-[0.18em] uppercase text-[#E2C173] block"
            />
            <EditableText
              as="h4"
              value={milestones.comparisonHeadline}
              onSave={(v) => setField('comparisonHeadline', v)}
              className="font-display font-bold text-[15px] leading-snug block"
            />
            <EditableText
              as="p"
              multiline
              value={milestones.comparisonDetail}
              onSave={(v) => setField('comparisonDetail', v)}
              className="font-display text-[11px] leading-[1.4] opacity-80 block"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 font-mono text-[9px] text-[#162844]/60 tabular-nums">
          <span>2026 Memory Archive</span>
          <span>06</span>
        </div>
      </div>
    </div>
  );
};
