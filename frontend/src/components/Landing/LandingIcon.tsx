export type LandingIconName =
  'mic' | 'lines' | 'cards' | 'message' | 'shield' | 'mapPin' | 'smartphone' | 'send' | 'play';

// Outline icons drawn on a 24x24 grid (Lucide-style), so we don't pull an icon library for 9 icons
const ICON_PATHS: Record<LandingIconName, string> = {
  mic: 'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z M19 10v2a7 7 0 0 1-14 0v-2 M12 19v3',
  lines: 'M5 7h14 M5 12h14 M5 17h10',
  cards:
    'M6 4h12a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z M6 13h12a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2Z',
  message: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z',
  mapPin: 'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  smartphone: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z M12 18h.01',
  send: 'M22 2 15 22l-4-9-9-4Z M22 2 11 13',
  play: 'M8 5v14l11-7Z',
};

const FILLED_ICONS: ReadonlySet<LandingIconName> = new Set(['play']);

interface LandingIconProps {
  name: LandingIconName;
  className?: string;
}

// Purely decorative: the text next to every icon already carries the meaning
export function LandingIcon({ name, className = 'h-5 w-5' }: LandingIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={FILLED_ICONS.has(name) ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
