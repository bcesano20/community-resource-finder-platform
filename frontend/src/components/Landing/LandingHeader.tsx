import { LANDING_SECTION_IDS } from '@/helpers/constants';

interface LandingHeaderProps {
  onTryDemo: () => void;
}

export function LandingHeader({ onTryDemo }: LandingHeaderProps) {
  return (
    <header className="border-b border-white/10 bg-blue-800">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <img src="/favicon.svg" alt="" width={32} height={32} className="h-8 w-8 shrink-0" />
          <span className="text-sm font-bold leading-tight text-white sm:text-base">
            Community Resources Finder
          </span>
        </div>

        {/* Navigation */}
        <nav aria-label="Main" className="flex shrink-0 items-center gap-6">
          <a
            href={`#${LANDING_SECTION_IDS.howItWorks}`}
            className="hidden rounded text-sm font-medium text-white hover:text-blue-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:inline"
          >
            How it works
          </a>
          <button type="button" onClick={onTryDemo} className="btn-light px-4 py-2 text-sm">
            Try the demo
          </button>
        </nav>
      </div>
    </header>
  );
}
