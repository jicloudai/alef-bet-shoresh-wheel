const STAR = 'M32 4 L40 23 L61 24 L45 38 L50 59 L32 48 L14 59 L19 38 L3 24 L24 23 Z';
export const starIcon = (size: number, on = true, stroke = 3) =>
  `<svg viewBox="0 0 64 64" width="${size}" aria-hidden="true"><path d="${STAR}" fill="${on ? '#FFC233' : '#EEE7FB'}" stroke="${on ? '#E08A00' : '#CFC2EE'}" stroke-width="${stroke}" stroke-linejoin="round"/></svg>`;
export const speaker = '<svg viewBox="0 0 24 24" width="24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
export const mic = (size: number) => `<svg viewBox="0 0 24 24" width="${size}" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
export const chevron = (dir: 'left' | 'right' | 'down', size: number) =>
  `<svg viewBox="0 0 24 24" width="${size}" style="flex:none" aria-hidden="true"><path d="${{ left: 'M15 5 L8 12 L15 19', right: 'M9 5 L16 12 L9 19', down: 'M6 9 L12 15 L18 9' }[dir]}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
