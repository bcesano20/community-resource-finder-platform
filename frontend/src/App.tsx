import { useState } from 'react';

import { Layout } from './Layout';

import { Footer } from './components';
import { ChatScreen } from './pages/ChatScreen';
import { LandingPage } from './pages/Landing';
import { UnlockScreen } from './pages/UnlockScreen';
import { useSession } from './hooks/useSession';

export function App() {
  const { isUnlocked, isLoading, error, unlock, lock } = useSession();
  const [hasStartedDemo, setHasStartedDemo] = useState<boolean>(false);

  const handleTryDemo = () => {
    setHasStartedDemo(true);
    // The landing is long: start the unlock screen from the top, not where the user scrolled to
    window.scrollTo({ top: 0 });
  };

  const renderScreen = () => {
    if (isUnlocked) {
      return <ChatScreen onSessionExpired={lock} />;
    }

    if (hasStartedDemo) {
      return (
        <UnlockScreen
          isLoading={isLoading}
          error={error}
          onUnlock={unlock}
          onBack={() => setHasStartedDemo(false)}
        />
      );
    }

    return <LandingPage onTryDemo={handleTryDemo} />;
  };

  return (
    <Layout>
      {renderScreen()}
      <Footer />
    </Layout>
  );
}
