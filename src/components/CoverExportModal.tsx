import React, { useRef, useState } from 'react';
import {
  Check,
  Download,
  Globe,
  Link2,
  LogOut,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { FoilFinish, PassportData } from '../types/passport';
import { COLOR_SWATCHES } from '../data/defaultPassport';
import { exportPassportCardPng } from '../utils/exportUtils';

interface CoverExportModalProps {
  open: boolean;
  onClose: () => void;
  data: PassportData;
  onChange: (next: PassportData) => void;
  onReset: () => void;
  onPublish: () => Promise<void>;
  isPublishing: boolean;
  publishStatusText: string | null;
  hasUnpublishedChanges: boolean;
  lastPublishedAt: Date | null;
  ownerEmail?: string | null;
  onSignOut: () => void;
  onCopyPublicLink: () => void;
}

export const CoverExportModal: React.FC<CoverExportModalProps> = ({
  open,
  onClose,
  data,
  onChange,
  onReset,
  onPublish,
  isPublishing,
  publishStatusText,
  hasUnpublishedChanges,
  lastPublishedAt,
  ownerEmail,
  onSignOut,
  onCopyPublicLink,
}) => {
  const [tab, setTab] = useState<'cover' | 'publish'>('cover');
  const [notice, setNotice] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const showTemp = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const handleExportPng = async () => {
    setIsExporting(true);
    try {
      await exportPassportCardPng(data);
      showTemp('PNG berhasil diunduh');
    } catch {
      showTemp('Gagal mengekspor PNG');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = (data.cover.ownerName || 'recap').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.href = url;
    a.download = `${slug}-${data.cover.year}-notebook.json`;
    a.click();
    URL.revokeObjectURL(url);
    showTemp('Backup JSON tersimpan');
  };

  const handleImportJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PassportData;
        if (parsed?.cover?.title && parsed?.profile?.stamps) {
          onChange(parsed);
          showTemp('Backup berhasil dimuat');
        } else {
          showTemp('Format JSON tidak valid');
        }
      } catch {
        showTemp('Gagal membaca file JSON');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Edit Cover and Publish"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] max-h-[88dvh] bg-[#F7F3EA] text-[#162844] rounded-2xl shadow-[0_22px_58px_rgba(4,12,8,0.5)] border border-[#162844]/15 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#162844]/12 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-[17px] leading-tight">
              Cover & Publish
            </h2>
            <p className="font-mono text-[10px] text-[#162844]/60 mt-0.5 truncate max-w-[260px]">
              {ownerEmail || 'Owner Studio'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full hover:bg-[#162844]/8 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Compact 2-Tab switcher */}
        <div className="grid grid-cols-2 gap-1.5 px-5 py-2.5 bg-[#EFE8DA]/70 border-b border-[#162844]/10">
          <button
            type="button"
            onClick={() => setTab('cover')}
            className={`min-h-[38px] rounded-xl font-mono text-[11px] font-medium cursor-pointer transition-colors ${
              tab === 'cover'
                ? 'bg-[#162844] text-[#FBF7EE] shadow-sm'
                : 'bg-white/70 text-[#162844]/75 hover:bg-white'
            }`}
          >
            Cover & Warna
          </button>
          <button
            type="button"
            onClick={() => setTab('publish')}
            className={`min-h-[38px] rounded-xl font-mono text-[11px] font-medium cursor-pointer transition-colors ${
              tab === 'publish'
                ? 'bg-[#162844] text-[#FBF7EE] shadow-sm'
                : 'bg-white/70 text-[#162844]/75 hover:bg-white'
            }`}
          >
            Publish & Export
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto drawer-scroll px-5 py-4 space-y-3.5">
          {notice && (
            <div className="px-3 py-2 rounded-lg bg-[#1F6A4A]/12 border border-[#1F6A4A]/25 text-[#145036] font-mono text-[11px] flex items-center gap-2">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {tab === 'cover' ? (
            <>
              <ModalInput
                label="Judul Notebook"
                value={data.cover.title}
                onChange={(v) => onChange({ ...data, cover: { ...data.cover, title: v } })}
              />
              <ModalInput
                label="Subjudul"
                value={data.cover.subtitle}
                onChange={(v) => onChange({ ...data, cover: { ...data.cover, subtitle: v } })}
              />
              <div className="grid grid-cols-2 gap-3">
                <ModalInput
                  label="Tahun"
                  value={data.cover.year}
                  mono
                  onChange={(v) => onChange({ ...data, cover: { ...data.cover, year: v } })}
                />
                <ModalInput
                  label="Volume / Edisi"
                  value={data.cover.passportNo}
                  mono
                  onChange={(v) => onChange({ ...data, cover: { ...data.cover, passportNo: v } })}
                />
              </div>
              <ModalInput
                label="Nama Pemilik"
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

              {/* Foil Finish */}
              <div className="space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#162844]/65 block">
                  Foil Emboss
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(['gold', 'silver', 'copper'] as FoilFinish[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => onChange({ ...data, cover: { ...data.cover, foil: f } })}
                      className={`py-2 rounded-lg font-mono text-[10.5px] uppercase cursor-pointer border transition-colors ${
                        data.cover.foil === f
                          ? 'bg-[#162844] text-[#F8D57E] border-[#162844]'
                          : 'bg-white text-[#162844]/75 border-[#162844]/14 hover:bg-white/90'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cover Tint */}
              <div className="space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#162844]/65 block">
                  Warna Sampul
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  {['#172A46', '#1F3B2E', '#4B1F24', '#2F2640', '#242933', '#3E2D20'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => onChange({ ...data, colors: { ...data.colors, coverTint: c } })}
                      className={`w-7 h-7 rounded-full border cursor-pointer ${
                        data.colors.coverTint === c
                          ? 'border-[#162844] scale-110 ring-2 ring-[#D24937]/40'
                          : 'border-black/15'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              {/* Cutting Mat Color */}
              <div className="space-y-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#162844]/65 block">
                  Warna Meja Cutting Mat
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  {COLOR_SWATCHES.mat.map((m) => (
                    <button
                      key={m.name}
                      type="button"
                      title={m.name}
                      onClick={() => onChange({ ...data, colors: { ...data.colors, matColor: m.color } })}
                      className={`w-7 h-7 rounded-full border cursor-pointer ${
                        data.colors.matColor === m.color
                          ? 'border-[#162844] scale-110 ring-2 ring-[#D24937]/40'
                          : 'border-black/15'
                      }`}
                      style={{ backgroundColor: m.color }}
                    />
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              {/* Public Publish Card */}
              <div className="p-4 rounded-xl bg-[#12261c] text-[#FBF7EE] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#F8D57E]">
                    <Globe className="w-3.5 h-3.5" />
                    <span>Public Showcase</span>
                  </span>
                  <span className="font-mono text-[9.5px] px-2 py-0.5 rounded-full bg-white/12">
                    {hasUnpublishedChanges ? 'Ada Draft Baru' : lastPublishedAt ? 'Live' : 'Belum Publish'}
                  </span>
                </div>
                <p className="font-display text-[12px] text-[#EEF6EF]/80 leading-relaxed">
                  {lastPublishedAt
                    ? `Terakhir dipublikasikan ${lastPublishedAt.toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}. Semua orang bisa melihat versi Live tanpa login.`
                    : 'Tekan tombol di bawah agar semua orang bisa membuka recap 2026 Anda lengkap dengan foto, video, stiker, dan coretan.'}
                </p>
                <button
                  type="button"
                  disabled={isPublishing}
                  onClick={() => void onPublish()}
                  className="w-full min-h-[44px] rounded-xl bg-[#F8D57E] text-[#162844] font-display font-bold text-[13px] cursor-pointer hover:bg-[#fae09e] disabled:opacity-60 transition-colors"
                >
                  {isPublishing
                    ? publishStatusText || 'Mempublikasikan…'
                    : hasUnpublishedChanges || !lastPublishedAt
                    ? 'Publish ke Publik Sekarang'
                    : 'Perbarui Versi Publik'}
                </button>
                <button
                  type="button"
                  onClick={onCopyPublicLink}
                  className="w-full flex items-center justify-center gap-1.5 min-h-[38px] rounded-xl bg-white/12 hover:bg-white/20 text-[#EEF6EF] font-mono text-[11px] cursor-pointer transition-colors"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Salin Link Publik</span>
                </button>
              </div>

              {/* Export & Backup */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => void handleExportPng()}
                  className="flex items-center justify-center gap-1.5 min-h-[42px] rounded-xl bg-white border border-[#162844]/15 text-[#162844] font-mono text-[10.5px] font-medium cursor-pointer hover:bg-[#162844]/5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isExporting ? 'Saving…' : 'Export PNG'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="flex items-center justify-center gap-1.5 min-h-[42px] rounded-xl bg-white border border-[#162844]/15 text-[#162844] font-mono text-[10.5px] font-medium cursor-pointer hover:bg-[#162844]/5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save JSON</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl bg-white border border-dashed border-[#162844]/25 text-[#162844]/85 font-mono text-[10.5px] cursor-pointer hover:bg-white/90"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Muat Backup JSON</span>
              </button>
              <input
                ref={jsonInputRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => {
                  handleImportJson(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />

              <div className="pt-2 border-t border-[#162844]/12 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onReset}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[#8E2318] hover:bg-[#D93829]/8 font-mono text-[10.5px] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Default</span>
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-[#162844]/80 hover:bg-[#162844]/8 font-mono text-[10.5px] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ModalInput: React.FC<{
  label: string;
  value: string;
  mono?: boolean;
  onChange: (value: string) => void;
}> = ({ label, value, mono, onChange }) => (
  <label className="block space-y-1">
    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#162844]/65 block">
      {label}
    </span>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full px-3 min-h-[40px] rounded-xl bg-white border border-[#162844]/15 text-[#162844] text-[13px] outline-none focus:ring-2 focus:ring-[#162844]/30 ${
        mono ? 'font-mono' : 'font-display'
      }`}
    />
  </label>
);
