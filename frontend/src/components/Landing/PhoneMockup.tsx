import { LandingIcon } from './LandingIcon';

interface SamplePlanCardInterface {
  title: string;
  category: string;
  details?: string;
  nextStep: string;
}

const SAMPLE_PLAN: SamplePlanCardInterface[] = [
  {
    title: 'Day center (example)',
    category: 'Hygiene and rest',
    details: '123 Example St · Mon to Fri, 9 am to 2 pm',
    nextStep: 'go there first thing tomorrow morning.',
  },
  {
    title: 'Employment service (example)',
    category: 'Career guidance',
    nextStep: 'book a guidance appointment.',
  },
];

// Static illustration of the chat screen. It is exposed as a single image to assistive tech,
// so its fake input and buttons are plain <div>s: nothing here should be focusable or clickable.
export function PhoneMockup() {
  return (
    <div
      role="img"
      aria-label="App preview: a person's story and a plan with two local resources"
      className="mx-auto w-full max-w-[320px] rounded-[2.5rem] border-[12px] border-blue-950 bg-gradient-to-br from-blue-600 to-blue-300 p-4 shadow-2xl shadow-blue-950/40"
    >
      {/* Chat Screen */}
      <div className="space-y-3 rounded-2xl bg-gray-100 p-3 text-xs">
        <p className="ml-auto max-w-[88%] rounded-2xl bg-blue-600 px-3 py-2 leading-snug text-white">
          I've been sleeping on the street for two months. I need somewhere to shower and I want to
          start looking for work again.
        </p>
        <p className="max-w-[80%] rounded-2xl bg-white px-3 py-2 leading-snug text-gray-900">
          Here's a plan with resources in your area:
        </p>
        {SAMPLE_PLAN.map((card) => (
          <div key={card.title} className="rounded-xl bg-gray-300 px-3 py-2.5">
            <p className="font-bold text-gray-900">{card.title}</p>
            <p className="text-[11px] text-gray-800">{card.category}</p>
            {card.details ? <p className="mt-1 text-[11px] text-gray-700">{card.details}</p> : null}
            <p className="mt-1 text-[11px] font-semibold leading-tight text-blue-800">
              Next step: {card.nextStep}
            </p>
          </div>
        ))}
      </div>

      {/* Input */}
      <div className="mt-3 flex items-center gap-2">
        <div className="flex-1 rounded-md bg-white px-3 py-2 text-[11px] text-gray-400">
          Type to refine the plan...
        </div>
        <div className="flex h-8 w-9 items-center justify-center rounded-md bg-blue-800 text-white">
          <LandingIcon name="send" className="h-4 w-4" />
        </div>
      </div>

      {/* Audio Button */}
      <div className="mt-3 flex justify-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white ring-4 ring-blue-200/80">
          <LandingIcon name="mic" className="h-6 w-6" />
        </div>
      </div>
    </div>
  );
}
