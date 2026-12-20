export type FoilFinish = 'gold' | 'silver' | 'copper';
export type CustomPageTemplate = 'journal' | 'photo' | 'checklist' | 'stat';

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
  colors: PassportThemeColors;
}
