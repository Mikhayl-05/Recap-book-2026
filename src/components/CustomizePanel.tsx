import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  ImagePlus,
  Link2,
  Plus,
  RotateCcw,
  Shuffle,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CustomPage,
  CustomPageTemplate,
  FoilFinish,
  PassportData,
} from '../types/passport';
import { COLOR_SWATCHES, createCustomPage } from '../data/defaultPassport';
import {
  compressImageFile,
  encodeShareHash,
  exportPassportCardPng,
} from '../utils/exportUtils';

type EditorTab =
  | 'cover'
  | 'profile'
  | 'highlight'
  | 'milestones'
  | 'rhythm'
  | 'summary'
  | 'pages'
  | 'theme';

interface CustomizePanelProps {
  open: boolean;
  data: PassportData;
  onChange: (next: PassportData) => void;
  onReset: () => void;
  onJumpSpread: (spread: number) => void;
  onJumpCustomPage: (customIndex: number) => void;
  requestedTab?: EditorTab | null;
  onClearRequestedTab?: () => void;
}

const TABS: { id: EditorTab; label: string; spread?: number }[] = [
  { id: 'cover', label: 'Cover', spread: 0 },
  { id: 'profile', label: 'Profile', spread: 1 },
  { id: 'highlight', label: 'Highlight', spread: 2 },
  { id: 'milestones', label: 'Memories', spread: 3 },
  { id: 'rhythm', label: 'Rhythm', spread: 4 },
  { id: 'summary', label: 'Closing', spread: 5 },
  { id: 'pages', label: 'Pages +' },
  { id: 'theme', label: 'Colors' },
];

const InputField: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  mono?: boolean;
}> = ({ label, value, onChange, placeholder, mono }) => (
  <label className="block space-y-1">
    <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/65">
      {label}
    </span>
    <input
      type="text"
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full px-3 py-2 text-[13px] rounded-[6px] bg-white border border-[#162844]/15 text-[#162844] focus:outline-none focus:border-[#162844]/50 focus:ring-2 focus:ring-[#162844]/10 transition-all ${
        mono ? 'font-mono tabular-nums' : 'font-display'
      }`}
    />
  </label>
);

const TextareaField: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
}> = ({ label, value, onChange, rows = 3 }) => (
  <label className="block space-y-1">
    <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/65">
      {label}
    </span>
    <textarea
      rows={rows}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3 py-2 text-[13px] rounded-[6px] bg-white border border-[#162844]/15 text-[#162844] font-display leading-snug resize-none focus:outline-none focus:border-[#162844]/50 focus:ring-2 focus:ring-[#162844]/10 transition-all"
    />
  </label>
);

export const CustomizePanel: React.FC<CustomizePanelProps> = ({
  open,
  data,
  onChange,
  onReset,
  onJumpSpread,
  onJumpCustomPage,
  requestedTab,
  onClearRequestedTab,
}) => {
  const [tab, setTab] = useState<EditorTab>('cover');
  const [selectedCustomIdx, setSelectedCustomIdx] = useState<number>(0);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const [exportingPng, setExportingPng] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const postcardInputRef = useRef<HTMLInputElement>(null);
  const customPhotoInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (requestedTab) {
      setTab(requestedTab);
      if (requestedTab === 'pages' && (data.customPages || []).length > 0) {
        setSelectedCustomIdx(Math.max(0, (data.customPages || []).length - 1));
      }
      onClearRequestedTab?.();
    }
  }, [requestedTab, onClearRequestedTab, data.customPages]);

  const customPages = data.customPages || [];
  const activeCustomPage: CustomPage | undefined =
    customPages[selectedCustomIdx] || customPages[0];

  const selectTab = (t: EditorTab, spread?: number) => {
    setTab(t);
    if (t === 'pages' && customPages.length > 0) {
      onJumpCustomPage(Math.min(selectedCustomIdx, customPages.length - 1));
      return;
    }
    if (typeof spread === 'number') {
      onJumpSpread(spread);
    }
  };

  const handleAddCustom = (template: CustomPageTemplate) => {
    const created = createCustomPage(template, customPages.length + 1);
    const nextPages = [...customPages, created];
    onChange({ ...data, customPages: nextPages });
    setSelectedCustomIdx(nextPages.length - 1);
    onJumpCustomPage(nextPages.length - 1);
  };

  const handleUpdateCustom = (idx: number, patch: Partial<CustomPage>) => {
    const nextPages = customPages.map((p, i) => (i === idx ? { ...p, ...patch } : p));
    onChange({ ...data, customPages: nextPages });
  };

  const handleDeleteCustom = (idx: number) => {
    const nextPages = customPages.filter((_, i) => i !== idx);
    onChange({ ...data, customPages: nextPages });
    const nextSel = Math.max(0, Math.min(idx, nextPages.length - 1));
    setSelectedCustomIdx(nextSel);
    if (nextPages.length > 0) {
      onJumpCustomPage(nextSel);
    } else {
      onJumpSpread(5);
    }
  };

  const handleDuplicateCustom = (idx: number) => {
    const src = customPages[idx];
    if (!src) return;
    const copy: CustomPage = {
      ...src,
      id: `cp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${src.title} (Copy)`,
    };
    const nextPages = [...customPages.slice(0, idx + 1), copy, ...customPages.slice(idx + 1)];
    onChange({ ...data, customPages: nextPages });
    setSelectedCustomIdx(idx + 1);
    onJumpCustomPage(idx + 1);
  };

  const handleMoveCustom = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= customPages.length) return;
    const nextPages = [...customPages];
    const [moved] = nextPages.splice(idx, 1);
    nextPages.splice(target, 0, moved);
    onChange({ ...data, customPages: nextPages });
    setSelectedCustomIdx(target);
    onJumpCustomPage(target);
  };

  const handleImageUpload = async (
    file: File | undefined,
    target: 'avatar' | 'postcard' | 'custom'
  ) => {
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await compressImageFile(file, 640);
      if (target === 'avatar') {
        onChange({ ...data, profile: { ...data.profile, avatarUrl: dataUrl } });
      } else if (target === 'postcard') {
        onChange({ ...data, highlight: { ...data.highlight, postcardUrl: dataUrl } });
      } else if (activeCustomPage) {
        const idx = customPages.indexOf(activeCustomPage);
        if (idx >= 0) handleUpdateCustom(idx, { photoUrl: dataUrl });
      }
    } catch {
      setUploadError('Could not load that image. Please choose a JPG, PNG, or WebP file.');
    }
  };

  const handleCopyShareLink = async () => {
    const { hash, strippedImages } = encodeShareHash(data);
    const url = `${window.location.origin}${window.location.pathname}#passport=${hash}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedNotice(
        strippedImages
          ? 'Link copied (uploaded photos stay local)'
          : 'Share link copied to clipboard'
      );
    } catch {
      window.location.hash = `passport=${hash}`;
      setCopiedNotice('Share hash added to URL bar');
    }
    window.setTimeout(() => setCopiedNotice(null), 3200);
  };

  const handleExportPng = async () => {
    setExportingPng(true);
    try {
      await exportPassportCardPng(data);
    } finally {
      window.setTimeout(() => setExportingPng(false), 400);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = (data.cover.ownerName || 'recap')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    a.href = url;
    a.download = `${slug}-${data.cover.year}-notebook.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PassportData;
        if (parsed?.cover?.title && parsed?.profile?.stamps) {
          onChange(parsed);
          setCopiedNotice('Notebook imported successfully');
          window.setTimeout(() => setCopiedNotice(null), 2600);
        } else {
          setUploadError('Invalid notebook JSON structure.');
        }
      } catch {
        setUploadError('Could not parse that JSON file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <aside
      role="dialog"
      aria-modal="false"
      aria-label="Customize notebook content"
      className={`fixed top-0 right-0 bottom-0 z-40 w-full sm:w-[408px] bg-[#F7F3EA]/98 backdrop-blur-md border-l border-[#162844]/14 shadow-[-12px_0_38px_rgba(4,12,8,0.28)] flex flex-col transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        open ? 'translate-x-0' : 'translate-x-full pointer-events-none'
      }`}
    >
      {/* Top drawer header with always-visible + Add Page button */}
      <div
        className="pb-3 px-4 pr-16 sm:pr-[148px] border-b border-[#162844]/12 shrink-0 flex items-center justify-between gap-2"
        style={{ paddingTop: 'max(1.05rem, env(safe-area-inset-top))' }}
      >
        <div className="min-w-0">
          <h2 className="font-display font-bold text-[16.5px] text-[#162844] leading-tight truncate">
            Notebook Studio
          </h2>
          <p className="font-mono text-[10px] text-[#162844]/62 mt-0.5 truncate">
            {12 + customPages.length} pages · Saved locally
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setTab('pages');
            handleAddCustom('journal');
          }}
          aria-label="Add new custom page"
          className="inline-flex items-center gap-1 px-2.5 min-h-[36px] rounded-[7px] bg-[#D24937] text-[#FDF7EC] font-display font-semibold text-[11.5px] shadow-sm hover:bg-[#b83b2a] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </div>

      {/* 4x2 Wrapped Grid Tabs — EVERY tab including Pages + and Colors is always 100% visible! */}
      <div className="grid grid-cols-4 gap-1.5 px-4 py-2.5 border-b border-[#162844]/10 shrink-0 bg-[#F2ECE0]/60">
        {TABS.map((t) => {
          const active = tab === t.id;
          const isPagesTab = t.id === 'pages';
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => selectTab(t.id, t.spread)}
              className={`px-1.5 min-h-[36px] rounded-[6px] font-mono text-[10.5px] font-medium transition-colors cursor-pointer whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#162844]/40 ${
                active
                  ? 'bg-[#162844] text-[#FBF7EE] shadow-sm'
                  : isPagesTab
                  ? 'bg-[#D24937]/12 text-[#8E2318] border border-[#D24937]/25 hover:bg-[#D24937]/20'
                  : 'bg-white/80 text-[#162844]/80 border border-[#162844]/10 hover:bg-white hover:text-[#162844]'
              }`}
            >
              {isPagesTab && customPages.length > 0 ? `Pages (${customPages.length})` : t.label}
            </button>
          );
        })}
      </div>

      {/* Scrollable active form */}
      <div className="flex-1 overflow-y-auto drawer-scroll px-5 py-4 space-y-4">
        {uploadError && (
          <div className="p-2.5 rounded-[6px] bg-[#D93829]/12 border border-[#D93829]/30 text-[12px] text-[#8E2318]">
            {uploadError}
          </div>
        )}

        {tab === 'cover' && (
          <div className="space-y-3.5">
            <InputField
              label="Eyebrow"
              value={data.cover.eyebrow}
              onChange={(v) => onChange({ ...data, cover: { ...data.cover, eyebrow: v } })}
            />
            <InputField
              label="Notebook Title"
              value={data.cover.title}
              onChange={(v) => onChange({ ...data, cover: { ...data.cover, title: v } })}
            />
            <InputField
              label="Subtitle"
              value={data.cover.subtitle}
              onChange={(v) => onChange({ ...data, cover: { ...data.cover, subtitle: v } })}
            />
            <div className="grid grid-cols-2 gap-3">
              <InputField
                label="Year"
                value={data.cover.year}
                mono
                onChange={(v) => onChange({ ...data, cover: { ...data.cover, year: v } })}
              />
              <InputField
                label="Volume / Edition"
                value={data.cover.passportNo}
                mono
                onChange={(v) => onChange({ ...data, cover: { ...data.cover, passportNo: v } })}
              />
            </div>
            <InputField
              label="Owner Name"
              value={data.cover.ownerName}
              onChange={(v) =>
                onChange({
                  ...data,
                  cover: { ...data.cover, ownerName: v },
                  profile: { ...data.profile, fullName: v },
                  summary: { ...data.summary, signature: v },
                })
              }
            />
            <InputField
              label="Issuing Desk / Office"
              value={data.cover.issuingOffice}
              onChange={(v) => onChange({ ...data, cover: { ...data.cover, issuingOffice: v } })}
            />

            <div className="space-y-1.5 pt-1">
              <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/65">
                Embossed Foil Finish
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['gold', 'silver', 'copper'] as FoilFinish[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => onChange({ ...data, cover: { ...data.cover, foil: f } })}
                    className={`py-2 rounded-[6px] font-mono text-[11px] capitalize border cursor-pointer transition-all ${
                      data.cover.foil === f
                        ? 'bg-[#162844] text-[#FBF7EE] border-[#162844]'
                        : 'bg-white text-[#162844] border-[#162844]/15 hover:border-[#162844]/40'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <TextareaField
              label="Back Cover Note"
              rows={2}
              value={data.cover.backNote}
              onChange={(v) => onChange({ ...data, cover: { ...data.cover, backNote: v } })}
            />
          </div>
        )}

        {tab === 'profile' && (
          <div className="space-y-4">
            {/* Avatar Upload */}
            <div className="flex items-center gap-3.5 p-3 rounded-[8px] bg-white border border-[#162844]/12">
              <div className="w-14 h-14 rounded-[6px] overflow-hidden bg-[#E7DFCF] shrink-0">
                <img
                  src={data.profile.avatarUrl}
                  alt="Avatar preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">
                <p className="font-display font-semibold text-[13px] text-[#162844]">
                  Profile Portrait
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[5px] bg-[#162844] text-white font-mono text-[10px] cursor-pointer hover:bg-[#1f375e] transition-colors"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Upload Photo</span>
                  </button>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e.target.files?.[0], 'avatar')}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <InputField
                label="Badge Top"
                value={data.profile.badgeTop}
                onChange={(v) => onChange({ ...data, profile: { ...data.profile, badgeTop: v } })}
              />
              <InputField
                label="Badge Sub"
                value={data.profile.badgeSub}
                onChange={(v) => onChange({ ...data, profile: { ...data.profile, badgeSub: v } })}
              />
            </div>

            <InputField
              label="Full Name"
              value={data.profile.fullName}
              onChange={(v) => onChange({ ...data, profile: { ...data.profile, fullName: v } })}
            />
            <div className="grid grid-cols-2 gap-3">
              <InputField
                label="Role / Practice"
                value={data.profile.role}
                onChange={(v) => onChange({ ...data, profile: { ...data.profile, role: v } })}
              />
              <InputField
                label="Location"
                value={data.profile.location}
                onChange={(v) => onChange({ ...data, profile: { ...data.profile, location: v } })}
              />
            </div>
            <TextareaField
              label="Personal Quote"
              rows={2}
              value={data.profile.quote}
              onChange={(v) => onChange({ ...data, profile: { ...data.profile, quote: v } })}
            />

            <div className="space-y-2 pt-1 border-t border-[#162844]/10">
              <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/65 block">
                Profile Stats
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {data.profile.stats.map((st, idx) => (
                  <div key={st.id} className="p-2 rounded-[6px] bg-white border border-[#162844]/10 space-y-1.5">
                    <input
                      type="text"
                      value={st.label}
                      onChange={(e) => {
                        const next = [...data.profile.stats];
                        next[idx] = { ...st, label: e.target.value };
                        onChange({ ...data, profile: { ...data.profile, stats: next } });
                      }}
                      className="w-full text-[11px] font-mono text-[#162844]/70 border-b border-[#162844]/12 pb-0.5 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={st.value}
                      onChange={(e) => {
                        const next = [...data.profile.stats];
                        next[idx] = { ...st, value: e.target.value };
                        onChange({ ...data, profile: { ...data.profile, stats: next } });
                      }}
                      className="w-full text-[15px] font-display font-bold text-[#162844] tabular-nums focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-1 border-t border-[#162844]/10">
              <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/65 block">
                12 Monthly Stamps
              </span>
              <div className="space-y-2">
                {data.profile.stamps.map((stamp, idx) => (
                  <div
                    key={stamp.id}
                    className="grid grid-cols-[44px_56px_1fr_auto] items-center gap-2 p-2 rounded-[6px] bg-white border border-[#162844]/10"
                  >
                    <input
                      type="checkbox"
                      checked={stamp.stamped}
                      title={`Toggle ${stamp.month}`}
                      onChange={(e) => {
                        const next = [...data.profile.stamps];
                        next[idx] = { ...stamp, stamped: e.target.checked };
                        onChange({ ...data, profile: { ...data.profile, stamps: next } });
                      }}
                      className="w-4 h-4 accent-[#162844] justify-self-center cursor-pointer"
                    />
                    <input
                      type="text"
                      value={stamp.code}
                      maxLength={5}
                      onChange={(e) => {
                        const next = [...data.profile.stamps];
                        next[idx] = { ...stamp, code: e.target.value.toUpperCase() };
                        onChange({ ...data, profile: { ...data.profile, stamps: next } });
                      }}
                      className="w-full font-mono font-semibold text-[11px] text-[#162844] uppercase focus:outline-none"
                    />
                    <input
                      type="text"
                      value={stamp.label}
                      onChange={(e) => {
                        const next = [...data.profile.stamps];
                        next[idx] = { ...stamp, label: e.target.value };
                        onChange({ ...data, profile: { ...data.profile, stamps: next } });
                      }}
                      className="w-full text-[12px] font-display text-[#162844] focus:outline-none min-w-0"
                    />
                    <input
                      type="color"
                      value={stamp.color}
                      onChange={(e) => {
                        const next = [...data.profile.stamps];
                        next[idx] = { ...stamp, color: e.target.value };
                        onChange({ ...data, profile: { ...data.profile, stamps: next } });
                      }}
                      className="w-6 h-6 rounded border-0 cursor-pointer bg-transparent p-0"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'highlight' && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <InputField
                label="Big Hero Number"
                value={data.highlight.heroNumber}
                mono
                onChange={(v) =>
                  onChange({ ...data, highlight: { ...data.highlight, heroNumber: v } })
                }
              />
              <InputField
                label="Unit Label"
                value={data.highlight.heroUnit}
                onChange={(v) =>
                  onChange({ ...data, highlight: { ...data.highlight, heroUnit: v } })
                }
              />
            </div>
            <InputField
              label="Editorial Headline"
              value={data.highlight.headline}
              onChange={(v) =>
                onChange({ ...data, highlight: { ...data.highlight, headline: v } })
              }
            />
            <TextareaField
              label="Story Note"
              rows={3}
              value={data.highlight.story}
              onChange={(v) =>
                onChange({ ...data, highlight: { ...data.highlight, story: v } })
              }
            />

            <div className="grid grid-cols-3 gap-2">
              {data.highlight.metrics.map((m, idx) => (
                <div key={idx} className="p-2 rounded-[6px] bg-white border border-[#162844]/10 space-y-1">
                  <input
                    type="text"
                    value={m.value}
                    onChange={(e) => {
                      const next = [...data.highlight.metrics];
                      next[idx] = { ...m, value: e.target.value };
                      onChange({ ...data, highlight: { ...data.highlight, metrics: next } });
                    }}
                    className="w-full font-mono font-bold text-[14px] text-[#162844] focus:outline-none tabular-nums"
                  />
                  <input
                    type="text"
                    value={m.label}
                    onChange={(e) => {
                      const next = [...data.highlight.metrics];
                      next[idx] = { ...m, label: e.target.value };
                      onChange({ ...data, highlight: { ...data.highlight, metrics: next } });
                    }}
                    className="w-full font-mono text-[9.5px] text-[#162844]/65 focus:outline-none"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-[#162844]/10">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/65">
                  Heatmap Pattern
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...data,
                      highlight: {
                        ...data.highlight,
                        heatmapSeed: Math.floor(Math.random() * 9999) + 1,
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 font-mono text-[10px] text-[#162844] hover:underline cursor-pointer"
                >
                  <Shuffle className="w-3 h-3" />
                  <span>Shuffle</span>
                </button>
              </div>
              <label className="block space-y-1">
                <div className="flex justify-between font-mono text-[10px] text-[#162844]/65">
                  <span>Activity Density</span>
                  <span className="tabular-nums">{Math.round(data.highlight.heatmapDensity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={0.95}
                  step={0.05}
                  value={data.highlight.heatmapDensity}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      highlight: {
                        ...data.highlight,
                        heatmapDensity: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full accent-[#D24937] cursor-pointer"
                />
              </label>
              <InputField
                label="Peak Day Note"
                value={data.highlight.peakDayLabel}
                mono
                onChange={(v) =>
                  onChange({ ...data, highlight: { ...data.highlight, peakDayLabel: v } })
                }
              />
            </div>

            {/* Postcard photo upload */}
            <div className="flex items-center gap-3 p-3 rounded-[8px] bg-white border border-[#162844]/12">
              <div className="w-16 h-12 rounded-[4px] overflow-hidden bg-[#2C3A4E] shrink-0">
                <img
                  src={data.highlight.postcardUrl}
                  alt="Postcard preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <input
                  type="text"
                  value={data.highlight.postcardLabel}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      highlight: { ...data.highlight, postcardLabel: e.target.value },
                    })
                  }
                  className="w-full text-[12px] font-display font-medium text-[#162844] focus:outline-none truncate"
                />
                <button
                  type="button"
                  onClick={() => postcardInputRef.current?.click()}
                  className="inline-flex items-center gap-1 font-mono text-[10px] text-[#162844] hover:underline cursor-pointer"
                >
                  <ImagePlus className="w-3 h-3" />
                  <span>Change Postcard Photo</span>
                </button>
                <input
                  ref={postcardInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e.target.files?.[0], 'postcard')}
                />
              </div>
            </div>
          </div>
        )}

        {tab === 'milestones' && (
          <div className="space-y-3.5">
            <InputField
              label="Timeline Title"
              value={data.milestones.title}
              onChange={(v) =>
                onChange({ ...data, milestones: { ...data.milestones, title: v } })
              }
            />
            <InputField
              label="Subtitle"
              value={data.milestones.subtitle}
              onChange={(v) =>
                onChange({ ...data, milestones: { ...data.milestones, subtitle: v } })
              }
            />

            <div className="space-y-2.5">
              {data.milestones.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="p-3 rounded-[8px] bg-white border border-[#162844]/12 space-y-2"
                >
                  <div className="grid grid-cols-[72px_1fr_auto] gap-2 items-center">
                    <input
                      type="text"
                      value={item.date}
                      onChange={(e) => {
                        const next = [...data.milestones.items];
                        next[idx] = { ...item, date: e.target.value };
                        onChange({ ...data, milestones: { ...data.milestones, items: next } });
                      }}
                      className="font-mono text-[10.5px] font-semibold text-[#162844] focus:outline-none uppercase"
                    />
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) => {
                        const next = [...data.milestones.items];
                        next[idx] = { ...item, title: e.target.value };
                        onChange({ ...data, milestones: { ...data.milestones, items: next } });
                      }}
                      className="font-display font-semibold text-[13px] text-[#162844] focus:outline-none min-w-0"
                    />
                    <input
                      type="color"
                      value={item.color}
                      onChange={(e) => {
                        const next = [...data.milestones.items];
                        next[idx] = { ...item, color: e.target.value };
                        onChange({ ...data, milestones: { ...data.milestones, items: next } });
                      }}
                      className="w-6 h-6 rounded border-0 cursor-pointer bg-transparent p-0"
                    />
                  </div>
                  <input
                    type="text"
                    value={item.note}
                    onChange={(e) => {
                      const next = [...data.milestones.items];
                      next[idx] = { ...item, note: e.target.value };
                      onChange({ ...data, milestones: { ...data.milestones, items: next } });
                    }}
                    className="w-full text-[12px] font-serif text-[#324052] focus:outline-none border-t border-[#162844]/8 pt-1.5"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[#162844]/10">
              <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/65 block">
                Comparison Badge
              </span>
              <div className="grid grid-cols-[80px_1fr] gap-2.5">
                <InputField
                  label="Figure"
                  value={data.milestones.comparisonValue}
                  mono
                  onChange={(v) =>
                    onChange({
                      ...data,
                      milestones: { ...data.milestones, comparisonValue: v },
                    })
                  }
                />
                <InputField
                  label="Headline"
                  value={data.milestones.comparisonHeadline}
                  onChange={(v) =>
                    onChange({
                      ...data,
                      milestones: { ...data.milestones, comparisonHeadline: v },
                    })
                  }
                />
              </div>
              <InputField
                label="Detail"
                value={data.milestones.comparisonDetail}
                onChange={(v) =>
                  onChange({
                    ...data,
                    milestones: { ...data.milestones, comparisonDetail: v },
                  })
                }
              />
            </div>
          </div>
        )}

        {tab === 'rhythm' && (
          <div className="space-y-3.5">
            <InputField
              label="Spread Title"
              value={data.rhythm.title}
              onChange={(v) => onChange({ ...data, rhythm: { ...data.rhythm, title: v } })}
            />
            <InputField
              label="Peak Hours Callout"
              value={data.rhythm.peakHourNote}
              onChange={(v) =>
                onChange({ ...data, rhythm: { ...data.rhythm, peakHourNote: v } })
              }
            />
            <div className="grid grid-cols-2 gap-3">
              <InputField
                label="Longest Streak"
                value={data.rhythm.streakValue}
                mono
                onChange={(v) =>
                  onChange({ ...data, rhythm: { ...data.rhythm, streakValue: v } })
                }
              />
              <InputField
                label="Streak Unit"
                value={data.rhythm.streakUnit}
                onChange={(v) =>
                  onChange({ ...data, rhythm: { ...data.rhythm, streakUnit: v } })
                }
              />
            </div>
            <InputField
              label="Streak Date Range"
              value={data.rhythm.streakRange}
              mono
              onChange={(v) =>
                onChange({ ...data, rhythm: { ...data.rhythm, streakRange: v } })
              }
            />

            <div className="space-y-2 pt-2 border-t border-[#162844]/10">
              <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/65 block">
                Weekly Hours (Mon–Sun)
              </span>
              <div className="space-y-1.5">
                {data.rhythm.weeklyDays.map((wd, idx) => (
                  <div key={wd.day} className="flex items-center gap-3">
                    <span className="font-mono text-[10.5px] text-[#162844]/75 w-9 shrink-0">
                      {wd.day}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={0.1}
                      value={wd.hours}
                      onChange={(e) => {
                        const next = [...data.rhythm.weeklyDays];
                        next[idx] = { ...wd, hours: Number(e.target.value) };
                        onChange({ ...data, rhythm: { ...data.rhythm, weeklyDays: next } });
                      }}
                      className="flex-1 accent-[#162D50] cursor-pointer"
                    />
                    <span className="font-mono text-[11px] font-medium text-[#162844] w-9 text-right tabular-nums">
                      {wd.hours.toFixed(1)}h
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#162844]/10">
              <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/65 block">
                Time Allocation (%)
              </span>
              {data.rhythm.focusHabits.map((h, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_64px] gap-2 items-center">
                  <input
                    type="text"
                    value={h.label}
                    onChange={(e) => {
                      const next = [...data.rhythm.focusHabits];
                      next[idx] = { ...h, label: e.target.value };
                      onChange({ ...data, rhythm: { ...data.rhythm, focusHabits: next } });
                    }}
                    className="px-2.5 py-1.5 text-[12px] rounded-[5px] bg-white border border-[#162844]/12 text-[#162844] focus:outline-none"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={h.share}
                    onChange={(e) => {
                      const next = [...data.rhythm.focusHabits];
                      next[idx] = { ...h, share: Math.max(0, Math.min(100, Number(e.target.value))) };
                      onChange({ ...data, rhythm: { ...data.rhythm, focusHabits: next } });
                    }}
                    className="px-2 py-1.5 text-[12px] font-mono text-right rounded-[5px] bg-white border border-[#162844]/12 text-[#162844] tabular-nums focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'summary' && (
          <div className="space-y-3.5">
            <InputField
              label="Summary Heading"
              value={data.summary.title}
              onChange={(v) => onChange({ ...data, summary: { ...data.summary, title: v } })}
            />
            <InputField
              label="Postcard Caption"
              value={data.summary.postcardCaption}
              onChange={(v) =>
                onChange({ ...data, summary: { ...data.summary, postcardCaption: v } })
              }
            />
            <TextareaField
              label="Reflection Quote"
              rows={3}
              value={data.summary.reflectionQuote}
              onChange={(v) =>
                onChange({ ...data, summary: { ...data.summary, reflectionQuote: v } })
              }
            />

            <div className="grid grid-cols-2 gap-3 pt-1 border-t border-[#162844]/10">
              <InputField
                label="Exit Port"
                value={data.summary.exitPort}
                mono
                onChange={(v) => onChange({ ...data, summary: { ...data.summary, exitPort: v } })}
              />
              <InputField
                label="Stamp Status"
                value={data.summary.exitStatus}
                mono
                onChange={(v) =>
                  onChange({ ...data, summary: { ...data.summary, exitStatus: v } })
                }
              />
              <InputField
                label="Exit Date"
                value={data.summary.exitDate}
                mono
                onChange={(v) => onChange({ ...data, summary: { ...data.summary, exitDate: v } })}
              />
              <InputField
                label="Stamp Code"
                value={data.summary.exitCode}
                mono
                onChange={(v) => onChange({ ...data, summary: { ...data.summary, exitCode: v } })}
              />
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-[6px] bg-white border border-[#162844]/12">
              <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/70">
                Exit Ink Color
              </span>
              <input
                type="color"
                value={data.summary.exitColor}
                onChange={(e) =>
                  onChange({ ...data, summary: { ...data.summary, exitColor: e.target.value } })
                }
                className="w-8 h-6 rounded border-0 cursor-pointer bg-transparent"
              />
            </div>

            <InputField
              label="Signature"
              value={data.summary.signature}
              onChange={(v) => onChange({ ...data, summary: { ...data.summary, signature: v } })}
            />
            <InputField
              label="Closing Note"
              value={data.summary.nextYearNote}
              onChange={(v) =>
                onChange({ ...data, summary: { ...data.summary, nextYearNote: v } })
              }
            />
          </div>
        )}

        {tab === 'pages' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/65 block">
                Add New Custom Page
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'journal', label: 'Journal Note' },
                    { id: 'photo', label: 'Photo Memory' },
                    { id: 'checklist', label: 'Checklist' },
                    { id: 'stat', label: 'Big Stat' },
                  ] as { id: CustomPageTemplate; label: string }[]
                ).map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleAddCustom(tpl.id)}
                    className="flex items-center justify-center gap-1.5 min-h-[42px] px-2.5 rounded-[7px] bg-[#162844] text-[#FBF7EE] font-display font-medium text-[12px] hover:bg-[#1e3559] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{tpl.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {customPages.length === 0 ? (
              <div className="p-4 rounded-[8px] bg-white border border-dashed border-[#162844]/20 text-center space-y-1.5">
                <p className="font-serif italic text-[15px] text-[#162844]">
                  No extra pages yet.
                </p>
                <p className="font-display text-[12px] text-[#162844]/65 leading-relaxed">
                  Pick any starter above to bind new custom sheets directly into your 3D notebook before the closing page.
                </p>
              </div>
            ) : (
              <>
                {/* Page list selector */}
                <div className="space-y-1.5">
                  <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/65 block">
                    Your Added Pages ({customPages.length})
                  </span>
                  <div className="space-y-1.5">
                    {customPages.map((cp, idx) => {
                      const active = activeCustomPage?.id === cp.id;
                      return (
                        <div
                          key={cp.id}
                          onClick={() => {
                            setSelectedCustomIdx(idx);
                            onJumpCustomPage(idx);
                          }}
                          className={`flex items-center gap-2 px-2.5 py-2 rounded-[7px] border cursor-pointer transition-all ${
                            active
                              ? 'bg-[#162844] text-[#FBF7EE] border-[#162844]'
                              : 'bg-white text-[#162844] border-[#162844]/12 hover:border-[#162844]/35'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full shrink-0 border border-white/50"
                            style={{ backgroundColor: cp.paperColor }}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-display font-semibold text-[12.5px] truncate leading-tight">
                              {cp.title || 'Untitled Page'}
                            </p>
                            <p className={`font-mono text-[9.5px] uppercase ${active ? 'opacity-75' : 'text-[#162844]/55'}`}>
                              Page {10 + idx} · {cp.template}
                            </p>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              aria-label="Move up"
                              disabled={idx === 0}
                              onClick={() => handleMoveCustom(idx, -1)}
                              className="p-1.5 rounded hover:bg-black/15 disabled:opacity-25 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Move down"
                              disabled={idx === customPages.length - 1}
                              onClick={() => handleMoveCustom(idx, 1)}
                              className="p-1.5 rounded hover:bg-black/15 disabled:opacity-25 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Duplicate page"
                              onClick={() => handleDuplicateCustom(idx)}
                              className="p-1.5 rounded hover:bg-black/15 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Delete page"
                              onClick={() => handleDeleteCustom(idx)}
                              className="p-1.5 rounded hover:bg-[#D93829]/25 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Live editor for active custom page */}
                {activeCustomPage && (() => {
                  const activeIdx = customPages.indexOf(activeCustomPage);
                  return (
                    <div className="space-y-3 pt-3 border-t border-[#162844]/12">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/70">
                          Editing Page {10 + activeIdx}
                        </span>
                        <select
                          aria-label="Page template"
                          value={activeCustomPage.template}
                          onChange={(e) =>
                            handleUpdateCustom(activeIdx, {
                              template: e.target.value as CustomPageTemplate,
                              checklist:
                                e.target.value === 'checklist' && activeCustomPage.checklist.length === 0
                                  ? ['First note or goal', 'Second note or goal']
                                  : activeCustomPage.checklist,
                            })
                          }
                          className="px-2 py-1 rounded-[5px] bg-white border border-[#162844]/15 font-mono text-[10.5px] text-[#162844] cursor-pointer"
                        >
                          <option value="journal">Journal</option>
                          <option value="photo">Photo</option>
                          <option value="checklist">Checklist</option>
                          <option value="stat">Big Stat</option>
                        </select>
                      </div>

                      <InputField
                        label="Eyebrow / Kicker"
                        value={activeCustomPage.eyebrow}
                        onChange={(v) => handleUpdateCustom(activeIdx, { eyebrow: v })}
                      />
                      <InputField
                        label="Page Title"
                        value={activeCustomPage.title}
                        onChange={(v) => handleUpdateCustom(activeIdx, { title: v })}
                      />

                      {activeCustomPage.template === 'stat' && (
                        <div className="grid grid-cols-[110px_1fr] gap-2.5">
                          <InputField
                            label="Big Number"
                            value={activeCustomPage.bigStat}
                            mono
                            onChange={(v) => handleUpdateCustom(activeIdx, { bigStat: v })}
                          />
                          <InputField
                            label="Label"
                            value={activeCustomPage.bigStatLabel}
                            onChange={(v) => handleUpdateCustom(activeIdx, { bigStatLabel: v })}
                          />
                        </div>
                      )}

                      {activeCustomPage.template === 'photo' && (
                        <div className="space-y-2 p-2.5 rounded-[7px] bg-white border border-[#162844]/12">
                          <div className="flex items-center gap-3">
                            <div className="w-16 h-12 rounded overflow-hidden bg-[#2C3A4E] shrink-0">
                              {activeCustomPage.photoUrl && (
                                <img
                                  src={activeCustomPage.photoUrl}
                                  alt="Custom page preview"
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => customPhotoInputRef.current?.click()}
                              className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-[6px] bg-[#162844] text-white font-mono text-[10px] cursor-pointer hover:bg-[#1e3559]"
                            >
                              <ImagePlus className="w-3.5 h-3.5" />
                              <span>Upload Photo</span>
                            </button>
                            <input
                              ref={customPhotoInputRef}
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleImageUpload(e.target.files?.[0], 'custom')}
                            />
                          </div>
                          <InputField
                            label="Photo Caption"
                            value={activeCustomPage.photoCaption}
                            onChange={(v) => handleUpdateCustom(activeIdx, { photoCaption: v })}
                          />
                        </div>
                      )}

                      <TextareaField
                        label={activeCustomPage.template === 'checklist' ? 'Intro Note' : 'Body Text'}
                        rows={3}
                        value={activeCustomPage.body}
                        onChange={(v) => handleUpdateCustom(activeIdx, { body: v })}
                      />

                      {activeCustomPage.template === 'checklist' && (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/65">
                              Checklist Items
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateCustom(activeIdx, {
                                  checklist: [...activeCustomPage.checklist, 'New item'],
                                })
                              }
                              className="font-mono text-[10px] text-[#162844] font-semibold hover:underline cursor-pointer"
                            >
                              + Add Item
                            </button>
                          </div>
                          {activeCustomPage.checklist.map((item, i) => (
                            <div key={i} className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={item}
                                onChange={(e) => {
                                  const next = [...activeCustomPage.checklist];
                                  next[i] = e.target.value;
                                  handleUpdateCustom(activeIdx, { checklist: next });
                                }}
                                className="flex-1 px-2.5 py-1.5 rounded-[5px] bg-white border border-[#162844]/14 text-[12px] text-[#162844] focus:outline-none"
                              />
                              <button
                                type="button"
                                aria-label="Remove item"
                                onClick={() =>
                                  handleUpdateCustom(activeIdx, {
                                    checklist: activeCustomPage.checklist.filter((_, j) => j !== i),
                                  })
                                }
                                className="p-1.5 rounded text-[#8E2318] hover:bg-[#D93829]/10 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {(activeCustomPage.template === 'journal' || activeCustomPage.template === 'stat') && (
                        <InputField
                          label="Pull Quote (Optional)"
                          value={activeCustomPage.quote}
                          onChange={(v) => handleUpdateCustom(activeIdx, { quote: v })}
                        />
                      )}

                      {/* Paper theme swatches */}
                      <div className="space-y-1.5">
                        <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/65 block">
                          Page Paper Color
                        </span>
                        <div className="grid grid-cols-6 gap-1.5">
                          {COLOR_SWATCHES.customPaper.map((sw) => (
                            <button
                              key={sw.name}
                              type="button"
                              title={sw.name}
                              onClick={() =>
                                handleUpdateCustom(activeIdx, {
                                  paperColor: sw.bg,
                                  textColor: sw.text,
                                  accentColor: sw.accent,
                                  stampColor: sw.accent,
                                })
                              }
                              className={`h-8 rounded-[5px] border-2 cursor-pointer transition-transform hover:scale-105 ${
                                activeCustomPage.paperColor === sw.bg
                                  ? 'border-[#162844] scale-105'
                                  : 'border-white shadow-sm'
                              }`}
                              style={{ backgroundColor: sw.bg }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-[1fr_auto] gap-2.5 items-end">
                        <InputField
                          label="Corner Ink Stamp"
                          value={activeCustomPage.stampText}
                          mono
                          onChange={(v) => handleUpdateCustom(activeIdx, { stampText: v })}
                        />
                        <input
                          type="color"
                          aria-label="Stamp ink color"
                          value={activeCustomPage.stampColor}
                          onChange={(e) =>
                            handleUpdateCustom(activeIdx, { stampColor: e.target.value })
                          }
                          className="w-10 h-9 rounded border border-[#162844]/15 bg-white cursor-pointer p-0.5"
                        />
                      </div>
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        )}

        {tab === 'theme' && (
          <div className="space-y-5">
            {/* Cover color */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/70">
                  Leather Cover Color
                </span>
                <input
                  type="color"
                  value={data.colors.coverTint}
                  onChange={(e) =>
                    onChange({
                      ...data,
                      colors: { ...data.colors, coverTint: e.target.value },
                    })
                  }
                  className="w-7 h-6 rounded cursor-pointer border-0 bg-transparent"
                />
              </div>
              <div className="flex gap-2">
                {['#162844', '#1E3A2F', '#4A1F28', '#2A2521', '#263850'].map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() =>
                      onChange({ ...data, colors: { ...data.colors, coverTint: hex } })
                    }
                    className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform hover:scale-105 ${
                      data.colors.coverTint === hex ? 'border-[#162844] scale-105' : 'border-white shadow-sm'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Set cover color ${hex}`}
                  />
                ))}
              </div>
            </div>

            {/* Highlight spread palette */}
            <div className="space-y-2">
              <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/70 block">
                Highlight Spread Paper
              </span>
              <div className="grid grid-cols-5 gap-2">
                {COLOR_SWATCHES.highlight.map((sw) => (
                  <button
                    key={sw.name}
                    type="button"
                    title={sw.name}
                    onClick={() => {
                      onJumpSpread(2);
                      onChange({
                        ...data,
                        colors: {
                          ...data.colors,
                          highlightBg: sw.bg,
                          highlightText: sw.text,
                          highlightAccent: sw.accent,
                        },
                      });
                    }}
                    className={`h-10 rounded-[6px] border-2 cursor-pointer transition-transform hover:scale-105 ${
                      data.colors.highlightBg === sw.bg
                        ? 'border-[#162844] scale-105'
                        : 'border-white shadow-sm'
                    }`}
                    style={{ backgroundColor: sw.bg }}
                  />
                ))}
              </div>
            </div>

            {/* Rhythm spread palette */}
            <div className="space-y-2">
              <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/70 block">
                Rhythm Spread Paper
              </span>
              <div className="grid grid-cols-5 gap-2">
                {COLOR_SWATCHES.rhythm.map((sw) => (
                  <button
                    key={sw.name}
                    type="button"
                    title={sw.name}
                    onClick={() => {
                      onJumpSpread(4);
                      onChange({
                        ...data,
                        colors: {
                          ...data.colors,
                          rhythmBg: sw.bg,
                          rhythmText: sw.text,
                          rhythmAccent: sw.accent,
                        },
                      });
                    }}
                    className={`h-10 rounded-[6px] border-2 cursor-pointer transition-transform hover:scale-105 ${
                      data.colors.rhythmBg === sw.bg
                        ? 'border-[#162844] scale-105'
                        : 'border-white shadow-sm'
                    }`}
                    style={{ backgroundColor: sw.bg }}
                  />
                ))}
              </div>
            </div>

            {/* Cutting mat palette */}
            <div className="space-y-2">
              <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/70 block">
                Cutting Mat Surface
              </span>
              <div className="grid grid-cols-5 gap-2">
                {COLOR_SWATCHES.mat.map((sw) => (
                  <button
                    key={sw.name}
                    type="button"
                    title={sw.name}
                    onClick={() =>
                      onChange({ ...data, colors: { ...data.colors, matColor: sw.color } })
                    }
                    className={`h-10 rounded-[6px] border-2 cursor-pointer transition-transform hover:scale-105 ${
                      data.colors.matColor === sw.color
                        ? 'border-[#162844] scale-105'
                        : 'border-white shadow-sm'
                    }`}
                    style={{ backgroundColor: sw.color }}
                  />
                ))}
              </div>
            </div>

            {/* Export & Backup section inside Theme tab too */}
            <div className="pt-3 border-t border-[#162844]/12 space-y-2">
              <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#162844]/70 block">
                Backup & Restore
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="flex items-center justify-center gap-1.5 py-2 rounded-[6px] bg-white border border-[#162844]/15 font-mono text-[11px] text-[#162844] hover:border-[#162844]/40 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => jsonInputRef.current?.click()}
                  className="flex items-center justify-center gap-1.5 py-2 rounded-[6px] bg-white border border-[#162844]/15 font-mono text-[11px] text-[#162844] hover:border-[#162844]/40 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Load JSON</span>
                </button>
                <input
                  ref={jsonInputRef}
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => handleImportJson(e.target.files?.[0])}
                />
              </div>

              <button
                type="button"
                onClick={onReset}
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded-[6px] font-mono text-[11px] text-[#8E2318] hover:bg-[#D93829]/8 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to Default Notebook</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Persistent footer export & share actions */}
      <div
        className="px-4 pt-3 border-t border-[#162844]/12 bg-[#F1ECE0] shrink-0 space-y-2"
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      >
        {copiedNotice && (
          <div className="flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-[5px] bg-[#1F5C45] text-white font-mono text-[10.5px]">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{copiedNotice}</span>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-[7px] bg-white border border-[#162844]/18 text-[#162844] font-display font-semibold text-[13px] hover:bg-[#FBF7EE] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Link2 className="w-4 h-4 shrink-0" />
            <span>Share Link</span>
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            disabled={exportingPng}
            className="flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-[7px] bg-[#162844] text-[#FBF7EE] font-display font-semibold text-[13px] hover:bg-[#1e3559] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{exportingPng ? 'Exporting…' : 'Export PNG'}</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
