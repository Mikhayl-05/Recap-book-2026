export type FoilFinish = 'gold' | 'silver' | 'copper';
export type CustomPageTemplate = 'journal' | 'photo' | 'checklist' | 'stat';

export type PhotoStyleMode = 'plain' | 'sticker' | 'polaroid';
export type BrushStyle = 'pen' | 'marker' | 'highlighter' | 'dashed' | 'neon';
export type PagePattern = 'none' | 'lined' | 'grid' | 'dots' | 'blueprint';
export type CanvasFontFamily = 'display' | 'serif' | 'mono' | 'hand';
export type TextBgStyle = 'none' | 'pill' | 'tape' | 'outline';

export type ClickActionType = 'none' | 'note' | 'confetti' | 'link';

export type ElementAnimIn =
  | 'none'
  | 'fade'
  | 'pop'
  | 'zoom'
  | 'slide-up'
  | 'slide-down'
  | 'slide-left'
  | 'slide-right'
  | 'drop'
  | 'flip'
  | 'typewriter'
  | 'blur';

export type ElementAnimOut =
  | 'none'
  | 'fade'
  | 'pop'
  | 'zoom'
  | 'slide-up'
  | 'slide-down'
  | 'slide-left'
  | 'slide-right';

export type ElementAnimLoop =
  | 'none'
  | 'float'
  | 'wiggle'
  | 'pulse'
  | 'bounce'
  | 'sway'
  | 'glow';

export type StrokeAnimIn = 'none' | 'draw' | 'fade' | 'pop' | 'zoom';
export type StrokeAnimOut = 'none' | 'fade' | 'undraw' | 'zoom';

export interface ElementAnimationConfig {
  in?: ElementAnimIn;
  out?: ElementAnimOut;
  loop?: ElementAnimLoop;
  durationMs?: number;
  delayMs?: number;
  outDurationMs?: number;
}

export interface StrokeAnimationConfig {
  in?: StrokeAnimIn;
  out?: StrokeAnimOut;
  durationMs?: number;
}

export interface CanvasClickAction {
  type: ClickActionType;
  value?: string;
}

export interface BaseCanvasElement {
  id: string;
  type: 'photo' | 'video' | 'text' | 'stat' | 'badge';
  x: number; // % relative to page width (can exceed 0..100 to overhang past notebook edges!)
  y: number; // % relative to page height (can exceed 0..100)
  width: number; // % relative to page width (e.g., 38)
  rotation: number; // degrees
  zIndex: number;
  clickAction?: CanvasClickAction;
  animation?: ElementAnimationConfig;
}

export interface MediaCanvasElement extends BaseCanvasElement {
  type: 'photo' | 'video';
  mediaId: string;
  src?: string; // local object/data URL or fallback bundled asset URL
  aspectRatio: number;
  styleMode: PhotoStyleMode;
  caption: string;
  tapeColor: string;
  hasTransparency?: boolean;
  muted?: boolean;
  isCloudSynced?: boolean;
}

export interface TextCanvasElement extends BaseCanvasElement {
  type: 'text';
  content: string;
  fontFamily: CanvasFontFamily;
  fontSize: number; // base px inside 430x580 page
  color: string;
  bgStyle: TextBgStyle;
  bgColor: string;
  bold: boolean;
  italic: boolean;
  align: 'left' | 'center' | 'right';
}

export interface StatCanvasElement extends BaseCanvasElement {
  type: 'stat';
  value: string;
  label: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
}

export interface BadgeCanvasElement extends BaseCanvasElement {
  type: 'badge';
  label: string;
  sublabel?: string;
  bgColor: string;
  textColor: string;
  variant: 'pill' | 'stamp' | 'tape';
}

export type CanvasElement =
  | MediaCanvasElement
  | TextCanvasElement
  | StatCanvasElement
  | BadgeCanvasElement;

export interface DoodlePoint {
  x: number; // 0..100% of page width
  y: number; // 0..100% of page height
}

export interface DoodleStroke {
  id: string;
  points: DoodlePoint[];
  color: string;
  width: number; // px in 430x580 coordinate space
  brush: BrushStyle;
  animation?: StrokeAnimationConfig;
}

export interface PageStyleOverride {
  paperColor?: string;
  pattern?: PagePattern;
}

export interface PageCanvasData {
  elements: CanvasElement[];
  strokes: DoodleStroke[];
  override?: PageStyleOverride;
  defaultStrokeAnim?: StrokeAnimationConfig;
}

export interface CustomPage {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  quote: string;
  template: CustomPageTemplate;
  paperColor: string;
  textColor: string;
  accentColor: string;
  photoUrl: string;
  photoCaption: string;
  checklist: string[];
  bigStat: string;
  bigStatLabel: string;
  stampText: string;
  stampColor: string;
}

export interface ProfileStat {
  id: string;
  label: string;
  value: string;
}

export interface MonthlyStamp {
  id: string;
  month: string;
  code: string;
  label: string;
  date: string;
  color: string;
  stamped: boolean;
  shape: 'circle' | 'oval' | 'oct' | 'rect';
  rotation: number;
}

export interface MilestoneItem {
  id: string;
  date: string;
  title: string;
  note: string;
  stampValue: string;
  color: string;
  tag: string;
}

export interface WeeklyDayValue {
  day: string;
  hours: number;
}

export interface PeakHourValue {
  label: string;
  value: number;
}

export interface PassportThemeColors {
  coverTint: string;
  highlightBg: string;
  highlightText: string;
  highlightAccent: string;
  rhythmBg: string;
  rhythmText: string;
  rhythmAccent: string;
  matColor: string;
}

export interface PassportData {
  cover: {
    eyebrow: string;
    title: string;
    subtitle: string;
    year: string;
    ownerName: string;
    passportNo: string;
    issuingOffice: string;
    foil: FoilFinish;
    backNote: string;
    editionLabel: string;
  };
  profile: {
    badgeTop: string;
    badgeSub: string;
    fullName: string;
    role: string;
    location: string;
    issuedDate: string;
    quote: string;
    avatarUrl: string;
    avatarCaption: string;
    stats: ProfileStat[];
    stampHeader: string;
    stampSubheader: string;
    stamps: MonthlyStamp[];
  };
  highlight: {
    eyebrow: string;
    heroNumber: string;
    heroUnit: string;
    headline: string;
    story: string;
    metrics: { label: string; value: string }[];
    heatmapTitle: string;
    heatmapCaption: string;
    heatmapSeed: number;
    heatmapDensity: number; // 0.3 to 0.95
    peakDayLabel: string;
    postcardUrl: string;
    postcardLabel: string;
    postcardStamp: string;
  };
  milestones: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: MilestoneItem[];
    comparisonKicker: string;
    comparisonHeadline: string;
    comparisonDetail: string;
    comparisonValue: string;
  };
  rhythm: {
    eyebrow: string;
    title: string;
    subtitle: string;
    peakHoursTitle: string;
    peakHourNote: string;
    peakHours: PeakHourValue[];
    streakLabel: string;
    streakValue: string;
    streakUnit: string;
    streakRange: string;
    weeklyTitle: string;
    weeklyDays: WeeklyDayValue[];
    focusHabits: { label: string; share: number }[];
  };
  summary: {
    eyebrow: string;
    title: string;
    postcardCaption: string;
    postcardLocation: string;
    reflectionQuote: string;
    highlights: string[];
    exitPort: string;
    exitCode: string;
    exitDate: string;
    exitStatus: string;
    exitColor: string;
    signature: string;
    nextYearNote: string;
  };
  customPages: CustomPage[];
  canvasPages?: Record<string, PageCanvasData>;
  colors: PassportThemeColors;
}
