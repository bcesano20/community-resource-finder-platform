import { LANDING_SECTION_IDS } from '@/helpers/constants';

import { PhoneMockup } from './PhoneMockup';

interface HeroSectionProps {
  onTryDemo: () => void;
}

export function HeroSection({ onTryDemo }: HeroSectionProps) {
  return (
    <section className="bg-gradient-to-br from-blue-700 via-blue-600 via-60% to-blue-300">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_auto] lg:gap-16 lg:py-24">
        {/* Text Container */}
        <div>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
            From a conversation on the street to a concrete support plan
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-blue-50">
            A volunteer records what someone experiencing homelessness tells them. The app
            transcribes it and, within minutes, suggests the community resources in the area that
            fit best, with address, opening hours and the next step to take.
          </p>
          {/* Buttons Container */}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:gap-4">
            <button type="button" onClick={onTryDemo} className="btn-light">
              I want to try it
            </button>
            <a href={`#${LANDING_SECTION_IDS.howItWorks}`} className="btn-outline-light">
              See how it works
            </a>
          </div>
        </div>

        {/* Mobile Sample Design */}
        <PhoneMockup />
      </div>
    </section>
  );
}
