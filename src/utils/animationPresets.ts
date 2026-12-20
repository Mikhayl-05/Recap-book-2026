import {
  CanvasElement,
  ElementAnimIn,
  ElementAnimLoop,
  ElementAnimOut,
  ElementAnimationConfig,
  StrokeAnimIn,
  StrokeAnimOut,
  StrokeAnimationConfig,
} from '../types/passport';

export const ANIM_IN_PRESETS: { id: ElementAnimIn; label: string; textOnly?: boolean }[] = [
  { id: 'none', label: 'Langsung' },
  { id: 'fade', label: 'Fade' },
  { id: 'pop', label: 'Pop' },
  { id: 'zoom', label: 'Zoom' },
  { id: 'slide-up', label: 'Naik' },
  { id: 'slide-down', label: 'Turun' },
  { id: 'slide-left', label: 'Kiri' },
  { id: 'slide-right', label: 'Kanan' },
  { id: 'drop', label: 'Jatuh' },
  { id: 'flip', label: 'Flip' },
  { id: 'blur', label: 'Blur' },
  { id: 'typewriter', label: 'Ketik', textOnly: true },
];

export const ANIM_OUT_PRESETS: { id: ElementAnimOut; label: string }[] = [
  { id: 'none', label: 'Langsung' },
  { id: 'fade', label: 'Fade' },
  { id: 'pop', label: 'Pop' },
  { id: 'zoom', label: 'Zoom' },
  { id: 'slide-up', label: 'Naik' },
  { id: 'slide-down', label: 'Turun' },
  { id: 'slide-left', label: 'Kiri' },
  { id: 'slide-right', label: 'Kanan' },
];

export const ANIM_LOOP_PRESETS: { id: ElementAnimLoop; label: string }[] = [
  { id: 'none', label: 'Diam' },
  { id: 'float', label: 'Melayang' },
  { id: 'wiggle', label: 'Goyang' },
  { id: 'pulse', label: 'Detak' },
  { id: 'bounce', label: 'Mantul' },
  { id: 'sway', label: 'Ayun' },
  { id: 'glow', label: 'Kilau' },
];

export const STROKE_IN_PRESETS: { id: StrokeAnimIn; label: string }[] = [
  { id: 'draw', label: 'Trail' },
  { id: 'fade', label: 'Fade' },
  { id: 'pop', label: 'Pop' },
  { id: 'zoom', label: 'Zoom' },
  { id: 'none', label: 'Langsung' },
];

export const STROKE_OUT_PRESETS: { id: StrokeAnimOut; label: string }[] = [
  { id: 'undraw', label: 'Hapus Trail' },
  { id: 'fade', label: 'Fade' },
  { id: 'zoom', label: 'Zoom' },
  { id: 'none', label: 'Langsung' },
];

export function resolveElementAnimation(
  el: CanvasElement,
  index: number
): Required<ElementAnimationConfig> {
  const defaultsByType: Record<CanvasElement['type'], { in: ElementAnimIn; out: ElementAnimOut; loop: ElementAnimLoop }> = {
    text: { in: 'fade', out: 'fade', loop: 'none' },
    photo: { in: 'pop', out: 'zoom', loop: 'none' },
    video: { in: 'zoom', out: 'fade', loop: 'none' },
    stat: { in: 'slide-up', out: 'slide-down', loop: 'none' },
    badge: { in: 'drop', out: 'pop', loop: 'none' },
  };
  const def = defaultsByType[el.type] || { in: 'fade', out: 'fade', loop: 'none' };
  return {
    in: el.animation?.in ?? def.in,
    out: el.animation?.out ?? def.out,
    loop: el.animation?.loop ?? def.loop,
    durationMs: el.animation?.durationMs ?? (el.type === 'text' && el.animation?.in === 'typewriter' ? 850 : 520),
    delayMs: el.animation?.delayMs ?? Math.min(480, index * 85),
    outDurationMs: el.animation?.outDurationMs ?? 280,
  };
}

export function resolveStrokeAnimation(
  strokeAnim?: StrokeAnimationConfig,
  pageDefault?: StrokeAnimationConfig
): Required<StrokeAnimationConfig> {
  return {
    in: strokeAnim?.in ?? pageDefault?.in ?? 'draw',
    out: strokeAnim?.out ?? pageDefault?.out ?? 'undraw',
    durationMs: strokeAnim?.durationMs ?? pageDefault?.durationMs ?? 720,
  };
}

export function getAnimInClass(anim: ElementAnimIn): string {
  switch (anim) {
    case 'fade': return 'anim-in-fade';
    case 'pop': return 'anim-in-pop';
    case 'zoom': return 'anim-in-zoom';
    case 'slide-up': return 'anim-in-slide-up';
    case 'slide-down': return 'anim-in-slide-down';
    case 'slide-left': return 'anim-in-slide-left';
    case 'slide-right': return 'anim-in-slide-right';
    case 'drop': return 'anim-in-drop';
    case 'flip': return 'anim-in-flip';
    case 'blur': return 'anim-in-blur';
    case 'typewriter': return 'anim-in-fade';
    default: return '';
  }
}

export function getAnimOutClass(anim: ElementAnimOut): string {
  switch (anim) {
    case 'fade': return 'anim-out-fade';
    case 'pop': return 'anim-out-pop';
    case 'zoom': return 'anim-out-zoom';
    case 'slide-up': return 'anim-out-slide-up';
    case 'slide-down': return 'anim-out-slide-down';
    case 'slide-left': return 'anim-out-slide-left';
    case 'slide-right': return 'anim-out-slide-right';
    default: return '';
  }
}

export function getAnimLoopClass(anim: ElementAnimLoop): string {
  switch (anim) {
    case 'float': return 'anim-loop-float';
    case 'wiggle': return 'anim-loop-wiggle';
    case 'pulse': return 'anim-loop-pulse';
    case 'bounce': return 'anim-loop-bounce';
    case 'sway': return 'anim-loop-sway';
    case 'glow': return 'anim-loop-glow';
    default: return '';
  }
}
