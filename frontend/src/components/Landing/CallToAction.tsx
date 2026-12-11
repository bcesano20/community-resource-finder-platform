import { LANDING_LINKS } from '@/helpers/constants';

export function CallToActionSection() {
  return (
    <section className="bg-blue-800">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-16 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:py-24">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-extrabold tracking-tight text-white">Give it a try</h2>
          <p className="mt-3 text-lg leading-relaxed text-blue-100">
            The demo is unlocked with an access code. Write to me and I&apos;ll send you one so you
            can try it at your own pace.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
          <a href={LANDING_LINKS.requestAccessCode} className="btn-light">
            Request an access code
          </a>
          <a
            href={LANDING_LINKS.github}
            target="_blank"
            rel="noreferrer"
            className="btn-outline-light"
          >
            View on GitHub
          </a>
        </div>
      </div>
    </section>
  );
}
