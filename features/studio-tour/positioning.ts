export type TargetRect = {
  top: number;
  left: number;
  width: number;
  height: number;
};

export type TipPosition = {
  top: number;
  left: number;
};

const SPOTLIGHT_PADDING = 8;
const TIP_GAP = 12;
const TIP_WIDTH = 320;
const TIP_HEIGHT = 168;
const VIEWPORT_PAD = 16;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function readTargetRect(targetId: string): TargetRect | null {
  const target = document.getElementById(targetId);
  if (!target) {
    return null;
  }

  const rect = target.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return null;
  }

  return {
    top: rect.top - SPOTLIGHT_PADDING,
    left: rect.left - SPOTLIGHT_PADDING,
    width: rect.width + SPOTLIGHT_PADDING * 2,
    height: rect.height + SPOTLIGHT_PADDING * 2,
  };
}

function getSideTipPosition(rect: TargetRect): TipPosition {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const tipWidth = Math.min(TIP_WIDTH, viewportWidth - VIEWPORT_PAD * 2);
  const maxLeft = viewportWidth - tipWidth - VIEWPORT_PAD;
  const maxTop = viewportHeight - TIP_HEIGHT - VIEWPORT_PAD;
  const spaceLeft = rect.left - VIEWPORT_PAD;
  const spaceRight = viewportWidth - (rect.left + rect.width) - VIEWPORT_PAD;
  const preferLeft = spaceLeft >= tipWidth + TIP_GAP || spaceLeft >= spaceRight;
  const left = preferLeft
    ? rect.left - tipWidth - TIP_GAP
    : rect.left + rect.width + TIP_GAP;

  return {
    top: clamp(rect.top, VIEWPORT_PAD, Math.max(VIEWPORT_PAD, maxTop)),
    left: clamp(left, VIEWPORT_PAD, Math.max(VIEWPORT_PAD, maxLeft)),
  };
}

export function getTipPosition(
  rect: TargetRect,
  preferSide: boolean,
): TipPosition {
  if (preferSide) {
    return getSideTipPosition(rect);
  }

  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const tipWidth = Math.min(TIP_WIDTH, viewportWidth - VIEWPORT_PAD * 2);
  const maxLeft = viewportWidth - tipWidth - VIEWPORT_PAD;

  const spaceBelow = viewportHeight - (rect.top + rect.height) - VIEWPORT_PAD;
  const spaceAbove = rect.top - VIEWPORT_PAD;
  const spaceLeft = rect.left - VIEWPORT_PAD;

  const fitsBelow = spaceBelow >= TIP_HEIGHT + TIP_GAP;
  const fitsAbove = spaceAbove >= TIP_HEIGHT + TIP_GAP;
  const fitsLeft = spaceLeft >= tipWidth + TIP_GAP;

  if (!fitsBelow && fitsLeft) {
    return getSideTipPosition(rect);
  }

  if (fitsBelow) {
    return {
      top: rect.top + rect.height + TIP_GAP,
      left: clamp(rect.left, VIEWPORT_PAD, Math.max(VIEWPORT_PAD, maxLeft)),
    };
  }

  if (fitsAbove) {
    return {
      top: rect.top - TIP_HEIGHT - TIP_GAP,
      left: clamp(rect.left, VIEWPORT_PAD, Math.max(VIEWPORT_PAD, maxLeft)),
    };
  }

  return getSideTipPosition(rect);
}
