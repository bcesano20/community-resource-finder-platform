import { useState } from 'react';

import { ERROR_MESSAGES } from '@/helpers/constants';
import { isValidAccessCode } from '@/helpers/formatters';

interface UnlockScreenProps {
  isLoading: boolean;
  error: string | null;
  onUnlock: (accessCode: string) => void;
  onBack: () => void;
}

export function UnlockScreen({ isLoading, error, onUnlock, onBack }: UnlockScreenProps) {
  const [accessCode, setAccessCode] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!isValidAccessCode(accessCode)) {
      setErrorMsg(ERROR_MESSAGES.EMPTY_CODE);
      return;
    }

    setErrorMsg(null);
    onUnlock(accessCode);
  };

  return (
    // Outer layer: full-width gradient background
    <div className="flex min-h-[400px] flex-1 flex-col justify-center bg-gradient-to-br from-blue-700 via-blue-500 to-blue-300 p-6">
      {/* Inner layer: one centered column that limits the width of everything inside */}
      <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-md flex-col gap-4">
        {/* type="button" so it never submits the form */}
        <button
          type="button"
          onClick={onBack}
          className="-ml-2 flex min-h-11 items-center gap-2 self-start rounded-lg px-2 text-sm font-medium text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span aria-hidden="true">←</span>
          Back
        </button>
        <h1 className="text-xl font-semibold text-white">Enter access code</h1>
        <input
          type="text"
          inputMode="text"
          aria-label="Access code"
          value={accessCode}
          onChange={(event) => setAccessCode(event.target.value)}
          className="rounded-lg border border-gray-300 px-4 py-3 text-base"
        />
        {errorMsg ? (
          <p className="text-sm font-bold text-gray-800">{errorMsg}</p>
        ) : error ? (
          <p className="text-sm font-bold text-gray-800">{error}</p>
        ) : null}
        <button
          type="submit"
          disabled={isLoading}
          className="rounded-lg bg-blue-800 px-4 py-3 font-medium text-white disabled:opacity-50"
        >
          {isLoading ? 'Checking...' : 'Continue'}
        </button>
      </form>
    </div>
  );
}
