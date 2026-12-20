import React, { useState } from 'react';
import { PassportData, MonthlyStamp } from '../../types/passport';
import { EditableText, useInlineEdit } from '../InlineEditContext';

interface ProfileStampProps {
  data: PassportData;
  onToggleStamp: (id: string) => void;
}

export const ProfileLeftPage: React.FC<{ data: PassportData; isMobile?: boolean }> = ({
  data,
  isMobile = false,
}) => {
  const { patchData, isEditMode } = useInlineEdit();
  const { profile, cover } = data;
  const [imgFailed, setImgFailed] = useState(false);

  const setProfileField = (field: keyof PassportData['profile'], value: string) => {
    patchData((prev) => ({
      ...prev,
      profile: { ...prev.profile, [field]: value },
    }));
  };

  return (
    <div
      className={`relative w-full h-full bg-[#FBF7EE] text-[#17202C] select-none overflow-visible ${
        isMobile ? 'rounded-[14px]' : 'rounded-l-[12px] rounded-r-[2px]'
      }`}
    >
      {/* Paper surface grain */}
      <div
        className={`absolute inset-0 paper-grain-overlay opacity-45 mix-blend-multiply pointer-events-none ${
          isMobile ? 'rounded-[14px]' : 'rounded-l-[12px]'
        }`}
      />

      {/* Spine gutter shadow (desktop spread only) */}
      {!isMobile && (
        <div
          className="absolute inset-y-0 right-0 w-10 pointer-events-none rounded-r-[2px]"
          style={{
            background:
              'linear-gradient(270deg, rgba(16,24,38,0.18) 0%, rgba(16,24,38,0.06) 45%, rgba(16,24,38,0) 100%)',
          }}
        />
      )}

      {/* Tactile sticking-out red "HELLO my name is" sticker badge */}
      <div
        aria-hidden={!isEditMode}
        className={`absolute bg-[#D93829] rounded-[7px] shadow-[0_6px_16px_rgba(18,22,28,0.28)] border border-white/25 overflow-hidden z-20 ${
          isEditMode ? 'pointer-events-auto' : 'pointer-events-none'
        } ${
          isMobile
            ? 'left-[14px] -top-[14px] w-[124px]'
            : '-left-[44px] top-[34px] w-[148px]'
        }`}
        style={{ transform: isMobile ? 'rotate(-4deg)' : 'rotate(-7deg)' }}
      >
        <div className="pt-1.5 pb-1 text-center text-white leading-none">
          <EditableText
            as="div"
            value={profile.badgeTop}
            onSave={(v) => setProfileField('badgeTop', v)}
            className="font-display font-extrabold text-[15px] tracking-[0.06em]"
          />
          <EditableText
            as="div"
            value={profile.badgeSub}
            onSave={(v) => setProfileField('badgeSub', v)}
            className="font-display text-[8.5px] font-medium opacity-95 mt-0.5"
          />
        </div>
        <div className="bg-white mx-1.5 mb-1.5 py-1.5 px-1 text-center rounded-[3px]">
          <span className="font-serif italic font-semibold text-[13px] text-[#162844] truncate block">
            {profile.fullName.split(' ')[0] || 'Friend'}
          </span>
        </div>
      </div>

      {/* Main page content */}
      <div className="relative z-10 h-full flex flex-col justify-between p-7 pl-8 pr-9">
        {/* Header strip */}
        <div className="flex items-start justify-between border-b border-[#162844]/15 pb-3 pl-[88px]">
          <div className="text-right ml-auto">
            <p className="font-mono text-[9.5px] tracking-[0.18em] text-[#162844]/60 uppercase">
              Page 01 · About Me
            </p>
            <p className="font-mono text-[10px] font-medium text-[#162844]/85 tabular-nums flex items-center justify-end gap-1">
              <span>Started</span>
              <EditableText
                value={profile.issuedDate}
                onSave={(v) => setProfileField('issuedDate', v)}
              />
            </p>
          </div>
        </div>

        {/* Avatar + details row */}
        <div className="flex gap-4 items-start pt-4">
          <div className="relative shrink-0">
            {/* Translucent masking tape corner */}
            <div
              aria-hidden="true"
              className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-12 h-4 bg-[#E6DCB8]/80 backdrop-blur-[1px] shadow-sm z-10"
              style={{ transform: 'translateX(-50%) rotate(-3deg)' }}
            />
            <div className="w-[116px] h-[142px] bg-white p-1.5 pb-4 shadow-[0_3px_10px_rgba(22,30,44,0.14)] border border-[#162844]/10 rotate-[-1.5deg]">
              <div className="w-full h-full overflow-hidden bg-[#E9E1D2] relative">
                {!imgFailed && profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#2C4568] to-[#162844] text-[#FBF7EE]">
                    <span className="font-serif text-[34px] font-semibold">
                      {(profile.fullName || 'M').slice(0, 1).toUpperCase()}
                    </span>
                  </div>
                )}
              </div>
              <EditableText
                as="p"
                value={profile.avatarCaption}
                onSave={(v) => setProfileField('avatarCaption', v)}
                className="font-mono text-[8px] text-[#162844]/55 text-center mt-1 truncate block"
              />
            </div>
          </div>

          <div className="flex-1 min-w-0 space-y-2.5 pt-1">
            <div>
              <p className="font-mono text-[9px] tracking-[0.16em] text-[#162844]/55 uppercase">
                My Name
              </p>
              <EditableText
                as="h2"
                value={profile.fullName}
                onSave={(v) => setProfileField('fullName', v)}
                className="font-serif font-semibold text-[25px] leading-[1.08] text-[#162844] break-words block"
              />
            </div>

            <div className="space-y-1.5 text-[12px]">
              <div className="border-b border-dotted border-[#162844]/25 pb-1">
                <span className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#162844]/50 block">
                  Practice
                </span>
                <EditableText
                  value={profile.role}
                  onSave={(v) => setProfileField('role', v)}
                  className="font-display font-medium text-[#1D2B3E] leading-snug block"
                />
              </div>
              <div className="border-b border-dotted border-[#162844]/25 pb-1">
                <span className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#162844]/50 block">
                  Home Base
                </span>
                <EditableText
                  value={profile.location}
                  onSave={(v) => setProfileField('location', v)}
                  className="font-display font-medium text-[#1D2B3E] block"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Motto quote */}
        <blockquote className="my-2 px-3 py-2.5 bg-[#F2ECDF]/85 border-t border-b border-[#162844]/12">
          <EditableText
            as="p"
            multiline
            value={profile.quote}
            onSave={(v) => setProfileField('quote', v)}
            className="font-serif italic text-[13.5px] leading-[1.48] text-[#223044] block"
          />
        </blockquote>

        {/* Custom stats 2x2 ledger */}
        <div className="grid grid-cols-2 gap-x-5 gap-y-3 pt-1">
          {profile.stats.slice(0, 4).map((stat) => (
            <div
              key={stat.id}
              className="border-b border-[#162844]/18 pb-1.5 flex items-baseline justify-between gap-2"
            >
              <EditableText
                value={stat.label}
                onSave={(v) =>
                  patchData((prev) => ({
                    ...prev,
                    profile: {
                      ...prev.profile,
                      stats: prev.profile.stats.map((s) =>
                        s.id === stat.id ? { ...s, label: v } : s
                      ),
                    },
                  }))
                }
                className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#162844]/60 truncate"
              />
              <EditableText
                value={stat.value}
                onSave={(v) =>
                  patchData((prev) => ({
                    ...prev,
                    profile: {
                      ...prev.profile,
                      stats: prev.profile.stats.map((s) =>
                        s.id === stat.id ? { ...s, value: v } : s
                      ),
                    },
                  }))
                }
                className="font-display font-bold text-[22px] text-[#162844] tabular-nums leading-none text-right"
              />
            </div>
          ))}
        </div>

        {/* Footer index */}
        <div className="flex items-center justify-between pt-2 font-mono text-[9.5px] text-[#162844]/60 tabular-nums">
          <span>{cover.passportNo}</span>
          <span>01</span>
        </div>
      </div>
    </div>
  );
};

const StampCircle: React.FC<{
  stamp: MonthlyStamp;
  onToggle: (id: string) => void;
}> = ({ stamp, onToggle }) => {
  const shapeRadius =
    stamp.shape === 'rect'
      ? 'rounded-[6px]'
      : stamp.shape === 'oval'
      ? 'rounded-[46%]'
      : stamp.shape === 'oct'
      ? 'rounded-[14px]'
      : 'rounded-full';

  return (
    <button
      type="button"
      data-interactive="true"
      aria-pressed={stamp.stamped}
      onClick={(e) => {
        e.stopPropagation();
        onToggle(stamp.id);
      }}
      title={stamp.stamped ? `Clear ${stamp.month} stamp` : `Add ${stamp.month} stamp`}
      className="group relative flex flex-col items-center justify-center p-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162844]/40 rounded-md min-h-[78px]"
    >
      <div
        className={`w-[88px] h-[72px] flex flex-col items-center justify-center transition-all duration-200 ${shapeRadius} ${
          stamp.stamped
            ? 'ink-stamp opacity-95 group-hover:scale-105'
            : 'border border-dashed border-[#162844]/22 bg-transparent opacity-40 group-hover:opacity-75'
        }`}
        style={{
          transform: `rotate(${stamp.rotation}deg)`,
          border: stamp.stamped ? `2px solid ${stamp.color}` : undefined,
          boxShadow: stamp.stamped ? `inset 0 0 0 2px #FBF7EE, inset 0 0 0 3px ${stamp.color}90` : undefined,
          color: stamp.stamped ? stamp.color : '#162844',
        }}
      >
        <span className="font-mono text-[8.5px] font-semibold tracking-[0.14em] leading-none">
          {stamp.month}
        </span>
        <span className="font-display font-extrabold text-[17px] leading-[1.1] tracking-[0.02em] my-0.5">
          {stamp.code}
        </span>
        <span className="font-mono text-[7.5px] tracking-[0.06em] opacity-85 leading-none border-t border-current/40 pt-0.5 px-1.5">
          {stamp.stamped ? stamp.date : 'OPEN'}
        </span>
      </div>
      <span className="font-display text-[10px] font-medium text-[#162844]/75 mt-1 truncate max-w-[92px]">
        {stamp.label}
      </span>
    </button>
  );
};

export const MonthlyStampsRightPage: React.FC<ProfileStampProps & { isMobile?: boolean }> = ({
  data,
  onToggleStamp,
  isMobile = false,
}) => {
  const { patchData } = useInlineEdit();
  const { profile } = data;
  const stampedCount = profile.stamps.filter((s) => s.stamped).length;

  return (
    <div
      className={`relative w-full h-full bg-[#FBF7EE] text-[#17202C] select-none overflow-hidden ${
        isMobile ? 'rounded-[14px]' : 'rounded-r-[12px] rounded-l-[2px]'
      }`}
    >
      {/* Paper grain + archival dot/line grid */}
      <div className="absolute inset-0 archival-grid opacity-80 pointer-events-none" />
      <div className="absolute inset-0 paper-grain-overlay opacity-35 mix-blend-multiply pointer-events-none" />

      {/* Spine gutter shadow */}
      {!isMobile && (
        <div
          className="absolute inset-y-0 left-0 w-10 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(16,24,38,0.16) 0%, rgba(16,24,38,0.05) 45%, rgba(16,24,38,0) 100%)',
          }}
        />
      )}

      <div className={`relative z-10 h-full flex flex-col justify-between p-7 ${isMobile ? 'px-6' : 'pl-9 pr-7'}`}>
        {/* Top header */}
        <div className="flex items-end justify-between border-b border-[#162844]/15 pb-3">
          <div>
            <p className="font-mono text-[9.5px] tracking-[0.18em] text-[#162844]/65 uppercase">
              Page 02 · Year Log
            </p>
            <EditableText
              as="h2"
              value={profile.stampHeader}
              onSave={(v) =>
                patchData((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, stampHeader: v },
                }))
              }
              className="font-display font-bold text-[22px] text-[#162844] leading-tight mt-0.5 block"
            />
          </div>
          <div className="text-right font-mono text-[10.5px] text-[#162844]/75 tabular-nums">
            <span className="font-semibold text-[#162844]">{stampedCount}</span> / 12 stamped
          </div>
        </div>

        {/* 12-month passport stamp grid */}
        <div className="grid grid-cols-3 gap-x-2 gap-y-2.5 my-auto py-2">
          {profile.stamps.map((stamp) => (
            <StampCircle key={stamp.id} stamp={stamp} onToggle={onToggleStamp} />
          ))}
        </div>

        {/* Subtle instruction + footer */}
        <div className="flex items-center justify-between pt-2 border-t border-[#162844]/12 font-mono text-[9.5px] text-[#162844]/62">
          <EditableText
            value={profile.stampSubheader}
            onSave={(v) =>
              patchData((prev) => ({
                ...prev,
                profile: { ...prev.profile, stampSubheader: v },
              }))
            }
          />
          <span className="tabular-nums">02</span>
        </div>
      </div>
    </div>
  );
};
