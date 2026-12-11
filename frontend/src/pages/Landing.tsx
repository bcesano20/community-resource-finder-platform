import { CallToActionSection, HeroSection, HowItWorksSection, LandingHeader } from '@/components';

interface LandingPageProps {
  onTryDemo: () => void;
}

export function LandingPage({ onTryDemo }: LandingPageProps) {
  // No lang attribute needed: the copy is English, the same as <html lang="en"> in index.html
  return (
    <div className="flex flex-1 flex-col">
      <LandingHeader onTryDemo={onTryDemo} />
      <HeroSection onTryDemo={onTryDemo} />
      <HowItWorksSection />
      <CallToActionSection />
    </div>
  );
}
