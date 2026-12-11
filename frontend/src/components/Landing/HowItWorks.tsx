import { HOW_IT_WORKS_VIDEO, LANDING_SECTION_IDS } from '@/helpers/constants';

import { LandingIcon, type LandingIconName } from './LandingIcon';

interface StepInterface {
  icon: LandingIconName;
  title: string;
  description: string;
}

interface HighlightInterface {
  icon: LandingIconName;
  title: string;
  description: string;
}

const STEPS: StepInterface[] = [
  {
    icon: 'mic',
    title: 'Record the story',
    description:
      'With one tap on the microphone, the app records what the person shares about their situation, in their own words.',
  },
  {
    icon: 'lines',
    title: 'It gets transcribed',
    description:
      "The audio is turned into text with OpenAI's Whisper and shows up in the chat as the volunteer's message.",
  },
  {
    icon: 'cards',
    title: 'The plan arrives',
    description:
      'Claude matches the story with local resources and replies with cards: place, address, opening hours and the next step.',
  },
  {
    icon: 'message',
    title: 'Refine it in writing',
    description:
      'If needed, up to two follow-up questions can be asked to adjust the plan before saying goodbye.',
  },
];

const HIGHLIGHTS: HighlightInterface[] = [
  {
    icon: 'shield',
    title: 'Nothing sensitive is stored.',
    description: 'No audio, transcripts or conversations are saved.',
  },
  {
    icon: 'mapPin',
    title: 'Real local resources.',
    description: 'The team adds and updates them from its own admin panel.',
  },
  {
    icon: 'smartphone',
    title: 'Built for mobile.',
    description: 'A lightweight web app, ready to use out on outreach rounds.',
  },
];

const TITLE_ID = 'how-it-works-title';

export function HowItWorksSection() {
  return (
    <section
      id={LANDING_SECTION_IDS.howItWorks}
      aria-labelledby={TITLE_ID}
      className="scroll-mt-4 bg-gray-100"
    >
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
        <h2
          id={TITLE_ID}
          className="text-3xl font-extrabold tracking-tight text-blue-950 sm:text-4xl"
        >
          How it works
        </h2>
        <p className="mt-4 max-w-3xl text-lg leading-relaxed text-gray-600">
          Everything happens in a short conversation, right from a phone. The volunteer doesn't need
          to know every resource in the city by heart: the assistant matches them with what they
          just heard and returns a clear plan to share on the spot.
        </p>

        {/* Steps */}
        <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-gray-200 bg-white p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                <LandingIcon name={step.icon} />
              </span>
              <p className="mt-5 text-sm text-gray-500">Step {index + 1}</p>
              <h3 className="mt-0.5 text-xl font-bold text-blue-950">{step.title}</h3>
              <p className="mt-3 leading-relaxed text-gray-600">{step.description}</p>
            </li>
          ))}
        </ol>

        {/* Flow Video */}
        <div className="mx-auto mt-14 max-w-4xl overflow-hidden rounded-2xl border-2 border-dashed border-blue-300/50 bg-blue-950">
          <video
            className="aspect-video w-full"
            controls
            muted
            playsInline
            preload="none"
            poster={HOW_IT_WORKS_VIDEO.poster}
            aria-label="Flow video: audio being recorded, transcription, plan cards and a question to refine the plan"
          >
            <source src={HOW_IT_WORKS_VIDEO.src} type="video/mp4" />
            Your browser can't play this video.
          </video>
        </div>

        {/* Highlights */}
        <ul className="mt-14 grid gap-6 md:grid-cols-3">
          {HIGHLIGHTS.map((highlight) => (
            <li key={highlight.title} className="flex gap-3">
              <LandingIcon
                name={highlight.icon}
                className="mt-0.5 h-5 w-5 shrink-0 text-blue-700"
              />
              <p className="leading-relaxed text-gray-600">
                <strong className="font-semibold text-blue-950">{highlight.title}</strong>{' '}
                {highlight.description}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
