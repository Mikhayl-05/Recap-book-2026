import React from 'react';
import { PassportData } from '../../types/passport';
import { EditableText, useInlineEdit } from '../InlineEditContext';

interface CoverProps {
  data: PassportData;
  isMobile?: boolean;
}

const DotMatrixSunburst: React.FC<{ color: string }> = ({ color }) => {
  const dots: { x: number; y: number; r: number; o: number }[] = [];
  const rows = 9;
  const cols = 9;
  const cx = (cols - 1) / 2;
  const cy = (rows - 1) / 2;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const dx = (c - cx) / 4.2;
      const dy = (r - cy) / 4.2;
      const dist = Math.hypot(dx, dy);
      if (dist <= 1.03) {
        const isRing = Math.abs(dist - 0.94) < 0.16;
        const isAxis = Math.abs(dx) < 0.08 || Math.abs(dy) < 0.08;
        const isMeridian = Math.abs(Math.abs(dx) - 0.48) < 0.12 && Math.abs(dy) < 0.88;
        const isParallel = Math.abs(Math.abs(dy) - 0.48) < 0.12 && Math.abs(dx) < 0.88;
        const active = isRing || isAxis || isMeridian || isParallel;
        dots.push({
          x: 16 + c * 11.5,
          y: 16 + r * 11.5,
          r: active ? 2.55 : 1.35,
          o: active ? 0.95 : 0.28,
        });
      }
    }
  }

  return (
    <svg
      width="124"
      height="124"
      viewBox="0 0 124 124"
      aria-hidden="true"
      className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.55)]"
    >
      <circle
        cx="62"
        cy="62"
        r="55"
        fill="none"
        stroke={color}
        strokeWidth="1"
        strokeDasharray="2.5 4.5"
        opacity="0.55"
      />
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={color} opacity={d.o} />
      ))}
    </svg>
  );
};

export const FrontCover: React.FC<CoverProps> = ({ data, isMobile = false }) => {
  const { patchData } = useInlineEdit();
  const { cover, colors } = data;
  const setCoverField = (field: keyof PassportData['cover'], value: string) => {
    patchData((prev) => ({
      ...prev,
      cover: { ...prev.cover, [field]: value },
    }));
  };
  const foilClass =
    cover.foil === 'silver'
      ? 'foil-silver'
      : cover.foil === 'copper'
      ? 'foil-copper'
      : 'foil-gold';
  const foilHex =
    cover.foil === 'silver'
      ? '#cfd7e2'
      : cover.foil === 'copper'
      ? '#df9f7e'
      : '#e2c173';

  return (
    <div
      className={`relative w-full h-full overflow-visible select-none ${
        isMobile ? 'rounded-[16px]' : 'rounded-r-[18px] rounded-l-[4px]'
      }`}
      style={{
        backgroundColor: colors.coverTint,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.14), inset 0 -2px 6px rgba(0,0,0,0.38)',
      }}
    >
      {/* Pebbled navy leather base */}
      <div
        className={`absolute inset-0 overflow-hidden ${
          isMobile ? 'rounded-[16px]' : 'rounded-r-[18px] rounded-l-[4px]'
        }`}
        style={{ backgroundColor: colors.coverTint }}
      >
        <div
          className="absolute inset-0 leather-cover-surface opacity-70 mix-blend-overlay"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(125deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0) 34%, rgba(0,0,0,0.16) 72%, rgba(0,0,0,0.34) 100%)',
          }}
        />
        {/* Leather spine crease & hinge groove */}
        <div
          className="absolute inset-y-0 left-0 w-9 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(0,0,0,0.44) 0%, rgba(0,0,0,0.14) 38%, rgba(255,255,255,0.09) 52%, rgba(0,0,0,0.18) 62%, rgba(0,0,0,0) 100%)',
          }}
        />

        {/* Stitched perimeter frame */}
        <div
          className="absolute inset-[14px] left-[28px] rounded-r-[10px] rounded-l-[3px] pointer-events-none"
          style={{
            border: `1.5px dashed ${foilHex}66`,
          }}
        />
        <div
          className="absolute inset-[20px] left-[34px] rounded-r-[7px] rounded-l-[2px] pointer-events-none"
          style={{
            border: `0.75px solid ${foilHex}28`,
          }}
        />

        {/* Embossed passport layout */}
        <div className="relative z-10 h-full flex flex-col items-center justify-between py-11 px-10 pl-12 text-center">
          <div className="space-y-2.5 w-full">
            <EditableText
              as="p"
              value={cover.eyebrow}
              onSave={(v) => setCoverField('eyebrow', v)}
              className="font-mono text-[10.5px] tracking-[0.28em] uppercase opacity-80 block"
              style={{ color: foilHex }}
            />
            <div className="h-px w-12 mx-auto" style={{ backgroundColor: `${foilHex}55` }} />
          </div>

          <div className="flex flex-col items-center gap-4 -mt-2 w-full">
            <EditableText
              as="h1"
              value={cover.title}
              onSave={(v) => setCoverField('title', v)}
              className={`font-display font-bold text-[42px] leading-[1.02] tracking-[-0.025em] ${foilClass}`}
              style={{ textWrap: 'balance' }}
            />
            <EditableText
              as="p"
              value={cover.subtitle}
              onSave={(v) => setCoverField('subtitle', v)}
              className="font-serif italic text-[15px] tracking-[0.01em] opacity-85"
              style={{ color: foilHex }}
            />

            <div className="my-2">
              <DotMatrixSunburst color={foilHex} />
            </div>

            <EditableText
              as="div"
              value={cover.year}
              onSave={(v) => setCoverField('year', v)}
              className={`font-mono font-semibold text-[32px] tracking-[0.14em] tabular-nums ${foilClass}`}
            />
          </div>

          <div className="w-full space-y-2 pt-3 border-t" style={{ borderColor: `${foilHex}30` }}>
            <EditableText
              as="p"
              value={cover.ownerName}
              onSave={(v) => setCoverField('ownerName', v)}
              className={`font-display font-semibold text-[15px] tracking-[0.12em] uppercase truncate block ${foilClass}`}
            />
            <div
              className="flex items-center justify-center gap-2 font-mono text-[10px] tracking-[0.12em] opacity-75 tabular-nums"
              style={{ color: foilHex }}
            >
              <EditableText
                value={cover.passportNo}
                onSave={(v) => setCoverField('passportNo', v)}
              />
              <span aria-hidden="true">·</span>
              <EditableText
                value={cover.issuingOffice}
                onSave={(v) => setCoverField('issuingOffice', v)}
                className="truncate"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Subtle tactile edge bookmarks peeking out behind the closed cover */}
      <div
        aria-hidden="true"
        className={`absolute top-[96px] h-[56px] rounded-r-[4px] shadow-md -z-10 ${
          isMobile ? '-right-[10px] w-[12px]' : '-right-[16px] w-[18px]'
        }`}
        style={{ backgroundColor: '#D63D2F', transform: 'rotate(2deg)' }}
      />
      <div
        aria-hidden="true"
        className={`absolute top-[202px] h-[78px] rounded-r-[3px] shadow-sm -z-10 ${
          isMobile ? '-right-[8px] w-[10px]' : '-right-[12px] w-[14px]'
        }`}
        style={{ backgroundColor: data.colors.highlightBg, transform: 'rotate(-1deg)' }}
      />
      <div
        aria-hidden="true"
        className={`absolute bottom-[112px] h-[64px] rounded-r-[3px] shadow-sm -z-10 ${
          isMobile ? '-right-[7px] w-[9px]' : '-right-[10px] w-[12px]'
        }`}
        style={{ backgroundColor: '#4E79A7', transform: 'rotate(1.5deg)' }}
      />
    </div>
  );
};

export const BackCover: React.FC<CoverProps> = ({ data, isMobile = false }) => {
  const { patchData } = useInlineEdit();
  const { cover, colors } = data;
  const setCoverField = (field: keyof PassportData['cover'], value: string) => {
    patchData((prev) => ({
      ...prev,
      cover: { ...prev.cover, [field]: value },
    }));
  };
  const foilHex =
    cover.foil === 'silver'
      ? '#cfd7e2'
      : cover.foil === 'copper'
      ? '#df9f7e'
      : '#e2c173';

  return (
    <div
      className={`relative w-full h-full overflow-hidden select-none ${
        isMobile ? 'rounded-[16px]' : 'rounded-l-[18px] rounded-r-[4px]'
      }`}
      style={{
        backgroundColor: colors.coverTint,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -2px 6px rgba(0,0,0,0.4)',
      }}
    >
      <div
        className="absolute inset-0 leather-cover-surface opacity-70 mix-blend-overlay"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(235deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0) 35%, rgba(0,0,0,0.22) 78%, rgba(0,0,0,0.38) 100%)',
        }}
      />
      {/* Spine groove on right edge */}
      <div
        className="absolute inset-y-0 right-0 w-9 pointer-events-none"
        style={{
          background:
            'linear-gradient(270deg, rgba(0,0,0,0.44) 0%, rgba(0,0,0,0.14) 38%, rgba(255,255,255,0.08) 52%, rgba(0,0,0,0.18) 62%, rgba(0,0,0,0) 100%)',
        }}
      />

      {/* Stitched perimeter */}
      <div
        className="absolute inset-[14px] right-[28px] rounded-l-[10px] rounded-r-[3px] pointer-events-none"
        style={{ border: `1.5px dashed ${foilHex}55` }}
      />

      <div className="relative z-10 h-full flex flex-col items-center justify-between py-14 px-12 pr-14 text-center">
        <EditableText
          value={cover.editionLabel}
          onSave={(v) => setCoverField('editionLabel', v)}
          className="font-mono text-[10px] tracking-[0.26em] uppercase opacity-70"
          style={{ color: foilHex }}
        />

        <div className="space-y-5 max-w-[260px]">
          <div
            className="w-16 h-16 mx-auto rounded-full flex items-center justify-center border"
            style={{ borderColor: `${foilHex}55` }}
          >
            <EditableText
              value={cover.year}
              onSave={(v) => setCoverField('year', v)}
              className="font-mono text-[13px] font-semibold tracking-[0.12em] text-center"
              style={{ color: foilHex }}
            />
          </div>
          <EditableText
            as="p"
            multiline
            value={cover.backNote}
            onSave={(v) => setCoverField('backNote', v)}
            className="font-serif italic text-[16px] leading-relaxed opacity-85 block"
            style={{ color: foilHex }}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-end justify-center gap-[3px] h-7 opacity-65" aria-hidden="true">
            {[2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1, 2, 1, 1, 2, 3, 1, 2, 1, 3, 1, 2].map((w, idx) => (
              <span
                key={idx}
                className="h-full inline-block"
                style={{ width: `${w}px`, backgroundColor: foilHex }}
              />
            ))}
          </div>
          <EditableText
            as="p"
            value={cover.passportNo}
            onSave={(v) => setCoverField('passportNo', v)}
            className="font-mono text-[9.5px] tracking-[0.2em] opacity-65 block"
            style={{ color: foilHex }}
          />
        </div>
      </div>
    </div>
  );
};
