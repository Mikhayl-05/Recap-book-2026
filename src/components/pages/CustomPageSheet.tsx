import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { CustomPage } from '../../types/passport';
import { EditableText, useInlineEdit } from '../InlineEditContext';

interface CustomPageSheetProps {
  page: CustomPage;
  pageNumber: number;
  side: 'left' | 'right';
  isMobile?: boolean;
}

export const CustomPageSheet: React.FC<CustomPageSheetProps> = ({
  page,
  pageNumber,
  side,
  isMobile = false,
}) => {
  const { patchData } = useInlineEdit();
  const [imgErr, setImgErr] = useState(false);

  const setField = (field: keyof CustomPage, value: string) => {
    patchData((prev) => ({
      ...prev,
      customPages: (prev.customPages || []).map((cp) =>
        cp.id === page.id ? { ...cp, [field]: value } : cp
      ),
    }));
  };

  const cornerClass = isMobile
    ? 'rounded-r-[14px] rounded-l-[4px]'
    : side === 'left'
    ? 'rounded-l-[12px] rounded-r-[2px]'
    : 'rounded-r-[12px] rounded-l-[2px]';

  const padClass = isMobile
    ? 'px-6 py-7 pl-7'
    : side === 'left'
    ? 'p-7 pl-8 pr-10'
    : 'p-7 pl-10 pr-8';

  const isDarkBg = (() => {
    const hex = page.paperColor.replace('#', '');
    if (hex.length !== 6) return false;
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 < 140;
  })();

  return (
    <div
      className={`relative w-full h-full select-none overflow-hidden ${cornerClass}`}
      style={{ backgroundColor: page.paperColor, color: page.textColor }}
    >
      {/* Archival cotton fiber grain */}
      <div
        className={`absolute inset-0 paper-grain-overlay pointer-events-none ${
          isDarkBg ? 'opacity-20 mix-blend-overlay' : 'opacity-42 mix-blend-multiply'
        }`}
      />

      {/* Ruled lines subtly behind journal pages */}
      {page.template === 'journal' && (
        <div
          aria-hidden="true"
          className="absolute inset-x-8 top-[128px] bottom-[68px] pointer-events-none opacity-25"
          style={{
            backgroundImage: `repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, ${page.textColor}44 27px, ${page.textColor}44 28px)`,
          }}
        />
      )}

      {/* Subtle blueprint/grid dots on checklist pages */}
      {page.template === 'checklist' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-35"
          style={{
            backgroundImage: `radial-gradient(${page.textColor}26 1px, transparent 1px)`,
            backgroundSize: '20px 20px',
          }}
        />
      )}

      {/* Realistic spine gutter shading */}
      {!isMobile && (
        <div
          className={`absolute inset-y-0 ${side === 'left' ? 'right-0' : 'left-0'} w-10 pointer-events-none`}
          style={{
            background:
              side === 'left'
                ? 'linear-gradient(270deg, rgba(16,24,38,0.20) 0%, rgba(16,24,38,0.06) 45%, rgba(16,24,38,0) 100%)'
                : 'linear-gradient(90deg, rgba(16,24,38,0.18) 0%, rgba(16,24,38,0.05) 45%, rgba(16,24,38,0) 100%)',
          }}
        />
      )}

      {/* Optional corner ink stamp */}
      {page.stampText.trim() && (
        <div
          aria-hidden="true"
          className={`absolute right-6 bottom-12 w-[78px] h-[78px] rounded-full flex items-center justify-center p-2 text-center pointer-events-none ${
            isDarkBg ? 'opacity-80' : 'ink-stamp opacity-75'
          }`}
          style={{
            transform: 'rotate(-14deg)',
            border: `2px solid ${page.stampColor}`,
            boxShadow: `inset 0 0 0 2px ${page.paperColor}, inset 0 0 0 3px ${page.stampColor}99`,
            color: page.stampColor,
          }}
        >
          <span className="font-mono font-semibold text-[9px] leading-tight tracking-[0.12em] uppercase break-words">
            {page.stampText}
          </span>
        </div>
      )}

      <div className={`relative z-10 h-full flex flex-col justify-between ${padClass}`}>
        {/* Header */}
        <div className="space-y-1 border-b border-current/16 pb-3">
          <div className="flex items-center justify-between gap-2 font-mono text-[9.5px] tracking-[0.18em] uppercase opacity-75">
            <EditableText
              value={page.eyebrow}
              onSave={(v) => setField('eyebrow', v)}
              className="truncate"
            />
            <span className="shrink-0 tabular-nums">
              {String(pageNumber).padStart(2, '0')}
            </span>
          </div>
          <EditableText
            as="h2"
            value={page.title || 'Untitled Page'}
            onSave={(v) => setField('title', v)}
            className="font-serif font-semibold text-[26px] leading-[1.08] break-words block"
          />
        </div>

        {/* Body tailored by template */}
        {page.template === 'journal' && (
          <div className="flex-1 flex flex-col justify-start py-4 space-y-5 overflow-hidden">
            <EditableText
              as="p"
              multiline
              value={page.body}
              onSave={(v) => setField('body', v)}
              className="font-display text-[13.5px] leading-[1.85] opacity-90 whitespace-pre-wrap break-words block"
            />
            {page.quote.trim() && (
              <blockquote className="mt-auto border-t border-b border-current/18 py-3">
                <EditableText
                  as="p"
                  multiline
                  value={page.quote}
                  onSave={(v) => setField('quote', v)}
                  className="font-serif italic text-[16px] leading-[1.4] block"
                  style={{ color: page.accentColor }}
                />
              </blockquote>
            )}
          </div>
        )}

        {page.template === 'photo' && (
          <div className="flex-1 flex flex-col justify-center gap-4 py-3 overflow-hidden">
            <div className="relative bg-white p-2 pb-5 shadow-[0_8px_20px_rgba(18,22,28,0.18)] border border-black/10 rotate-[-1deg]">
              <div
                aria-hidden="true"
                className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-12 h-4 bg-[#E6DCB8]/85 shadow-sm"
                style={{ transform: 'translateX(-50%) rotate(2deg)' }}
              />
              <div className="w-full h-[210px] overflow-hidden bg-[#2C3A4E]">
                {!imgErr && page.photoUrl ? (
                  <img
                    src={page.photoUrl}
                    alt={page.photoCaption || page.title}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setImgErr(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#F2A65A] via-[#D96B43] to-[#273859] flex items-center justify-center text-white/90 font-serif italic text-[14px] px-4 text-center">
                    Upload a photo in Customize → Pages
                  </div>
                )}
              </div>
              {page.photoCaption && (
                <EditableText
                  as="p"
                  value={page.photoCaption}
                  onSave={(v) => setField('photoCaption', v)}
                  className="font-serif italic text-[11px] text-[#243245] text-center mt-1.5 truncate block"
                />
              )}
            </div>
            <EditableText
              as="p"
              multiline
              value={page.body}
              onSave={(v) => setField('body', v)}
              className="font-display text-[12.5px] leading-[1.58] opacity-88 break-words pr-12 block"
            />
          </div>
        )}

        {page.template === 'checklist' && (
          <div className="flex-1 flex flex-col justify-start py-4 space-y-4 overflow-hidden">
            {page.body && (
              <EditableText
                as="p"
                multiline
                value={page.body}
                onSave={(v) => setField('body', v)}
                className="font-display text-[12.5px] leading-relaxed opacity-82 block"
              />
            )}
            <ul className="space-y-3">
              {(page.checklist || []).slice(0, 7).map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 border-b border-dotted border-current/25 pb-2 text-[13px] leading-snug"
                >
                  <span
                    className="mt-0.5 w-4 h-4 rounded-[3px] shrink-0 border flex items-center justify-center font-mono text-[9px] font-semibold"
                    style={{ borderColor: page.accentColor, color: page.accentColor }}
                  >
                    {idx + 1}
                  </span>
                  <EditableText
                    value={item}
                    onSave={(v) =>
                      patchData((prev) => ({
                        ...prev,
                        customPages: (prev.customPages || []).map((cp) =>
                          cp.id === page.id
                            ? {
                                ...cp,
                                checklist: (cp.checklist || []).map((line, i) =>
                                  i === idx ? v : line
                                ),
                              }
                            : cp
                        ),
                      }))
                    }
                    className="font-display break-words flex-1"
                  />
                </li>
              ))}
            </ul>
          </div>
        )}

        {page.template === 'stat' && (
          <div className="flex-1 flex flex-col justify-center gap-3 py-2 overflow-hidden">
            <EditableText
              as="div"
              value={page.bigStat || '00'}
              onSave={(v) => setField('bigStat', v)}
              className="font-serif font-bold text-[86px] leading-[0.9] tracking-[-0.03em] tabular-nums break-words block"
              style={{ color: page.accentColor }}
            />
            <EditableText
              as="p"
              value={page.bigStatLabel}
              onSave={(v) => setField('bigStatLabel', v)}
              className="font-display font-semibold text-[21px] leading-snug block"
            />
            <div className="h-px w-14 bg-current/30 my-1" />
            <EditableText
              as="p"
              multiline
              value={page.body}
              onSave={(v) => setField('body', v)}
              className="font-display text-[13px] leading-[1.6] opacity-88 max-w-[300px] block"
            />
            {page.quote.trim() && (
              <EditableText
                as="p"
                multiline
                value={page.quote}
                onSave={(v) => setField('quote', v)}
                className="font-serif italic text-[14px] opacity-82 pt-2 pr-14 block"
              />
            )}
          </div>
        )}

        {/* Footer index */}
        <div className="flex items-center justify-between pt-2 border-t border-current/14 font-mono text-[9.5px] opacity-65 tabular-nums">
          <span>Custom Page · {page.template}</span>
          <span>{String(pageNumber).padStart(2, '0')}</span>
        </div>
      </div>
    </div>
  );
};

interface BlankNotesSheetProps {
  pageNumber: number;
  side: 'left' | 'right';
  isMobile?: boolean;
  onAddPage: () => void;
}

export const BlankNotesSheet: React.FC<BlankNotesSheetProps> = ({
  pageNumber,
  side,
  isMobile = false,
  onAddPage,
}) => {
  const cornerClass = isMobile
    ? 'rounded-r-[14px] rounded-l-[4px]'
    : side === 'left'
    ? 'rounded-l-[12px] rounded-r-[2px]'
    : 'rounded-r-[12px] rounded-l-[2px]';

  return (
    <div
      className={`relative w-full h-full bg-[#FBF7EE] text-[#162844] select-none overflow-hidden ${cornerClass}`}
    >
      <div className="absolute inset-0 archival-grid opacity-75 pointer-events-none" />
      <div className="absolute inset-0 paper-grain-overlay opacity-40 mix-blend-multiply pointer-events-none" />

      {!isMobile && (
        <div
          className={`absolute inset-y-0 ${side === 'left' ? 'right-0' : 'left-0'} w-10 pointer-events-none`}
          style={{
            background:
              side === 'left'
                ? 'linear-gradient(270deg, rgba(16,24,38,0.18) 0%, rgba(16,24,38,0.06) 45%, rgba(16,24,38,0) 100%)'
                : 'linear-gradient(90deg, rgba(16,24,38,0.16) 0%, rgba(16,24,38,0.05) 45%, rgba(16,24,38,0) 100%)',
          }}
        />
      )}

      <div className="relative z-10 h-full flex flex-col items-center justify-between p-8 text-center">
        <div className="w-full flex items-center justify-between border-b border-[#162844]/14 pb-3 font-mono text-[9.5px] tracking-[0.18em] uppercase text-[#162844]/60">
          <span>Notes & Sketches</span>
          <span className="tabular-nums">{String(pageNumber).padStart(2, '0')}</span>
        </div>

        <div className="space-y-4 max-w-[240px]">
          <p className="font-serif italic text-[20px] text-[#162844]/85 leading-snug">
            Room for one more memory.
          </p>
          <p className="font-display text-[12px] text-[#162844]/65 leading-relaxed">
            This notebook expands dynamically. Add a journal entry, photo frame, checklist, or stat page.
          </p>
          <button
            type="button"
            data-interactive="true"
            onClick={(e) => {
              e.stopPropagation();
              onAddPage();
            }}
            className="inline-flex items-center gap-2 px-4 min-h-[44px] rounded-full bg-[#162844] text-[#FBF7EE] font-display font-medium text-[12.5px] shadow-[0_6px_16px_rgba(22,40,68,0.22)] hover:bg-[#1e3559] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Custom Page</span>
          </button>
        </div>

        <div className="w-full pt-2 border-t border-[#162844]/12 font-mono text-[9.5px] text-[#162844]/55 tabular-nums flex justify-between">
          <span>Grid 5.5mm</span>
          <span>{String(pageNumber).padStart(2, '0')}</span>
        </div>
      </div>
    </div>
  );
};
