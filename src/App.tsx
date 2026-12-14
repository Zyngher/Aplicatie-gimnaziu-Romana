import { lazy, Suspense, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './components/AuthProvider';
import { NavigationProvider, useNavigation } from './lib/navigation';
import { initDevDemoSession } from './lib/devDemo';
import { Home } from './components/screens/Home';
import { AccountScreen } from './components/screens/AccountScreen';
import { OrtogrameHome } from './components/screens/OrtogrameHome';
import { SetDetail } from './components/screens/SetDetail';
import { ExerciseScreen } from './components/screens/ExerciseScreen';
import { SetComplete } from './components/screens/SetComplete';
import { SinonimeAntonimeHome } from './components/screens/SinonimeAntonimeHome';
import { TopicDetail } from './components/screens/TopicDetail';
import { SynAntExerciseScreen } from './components/screens/SynAntExerciseScreen';
import { TopicComplete } from './components/screens/TopicComplete';
import { LongPressEmoteOverlay } from './components/LongPressEmoteOverlay';

const AnimationsPreview = lazy(() =>
  import('./components/screens/AnimationsPreview').then((m) => ({ default: m.AnimationsPreview })),
);
const EffectsGallery = lazy(() =>
  import('./components/screens/EffectsGallery').then((m) => ({ default: m.EffectsGallery })),
);
const SessionShowcase = lazy(() =>
  import('./components/screens/SessionShowcase').then((m) => ({ default: m.SessionShowcase })),
);

function Router() {
  const navigation = useNavigation();
  switch (navigation.current.name) {
    case 'home':
      return <Home />;
    case 'account':
      return <AccountScreen />;
    case 'ortogrameHome':
      return <OrtogrameHome />;
    case 'setDetail':
      return <SetDetail />;
    case 'exercise':
      return <ExerciseScreen />;
    case 'setComplete':
      return <SetComplete />;
    case 'sinonimeAntonimeHome':
      return <SinonimeAntonimeHome />;
    case 'topicDetail':
      return <TopicDetail />;
    case 'synantExercise':
      return <SynAntExerciseScreen />;
    case 'topicComplete':
      return <TopicComplete />;
    default: {
      const _exhaustive: never = navigation.current;
      return _exhaustive;
    }
  }
}

function DemoApp() {
  const [initialStack] = useState(() => initDevDemoSession());

  return (
    <ErrorBoundary>
      <NavigationProvider initialStack={initialStack}>
        <Router />
      </NavigationProvider>
      <LongPressEmoteOverlay />
      <div
        data-emote-ignore="true"
        style={{
          position: 'fixed',
          right: '12px',
          bottom: '12px',
          zIndex: 800,
          padding: '8px 12px',
          borderRadius: '10px',
          border: '1.5px solid #c23b33',
          background: '#fdfaf3',
          color: '#241f1a',
          fontSize: '13px',
          fontWeight: 600,
          boxShadow: '0 4px 14px rgba(36, 31, 26, 0.16)',
        }}
      >
        Mod demo local (Set 1–9 = 100%, toate cele 9 stickere, nu modifică contul) ·{' '}
        <a href="/" style={{ color: '#b5342b', fontWeight: 700 }}>
          Ieși din demo
        </a>
      </div>
    </ErrorBoundary>
  );
}

function App() {
  const searchParams =
    import.meta.env.DEV && typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : null;

  if (searchParams?.get('preview') === 'animatii') {
    return (
      <ErrorBoundary>
        <Suspense fallback={<p style={{ padding: '24px' }}>Se încarcă previzualizarea...</p>}>
          <AnimationsPreview />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (searchParams?.get('preview') === 'rezumat') {
    return (
      <ErrorBoundary>
        <Suspense fallback={<p style={{ padding: '24px' }}>Se încarcă previzualizarea...</p>}>
          <SessionShowcase />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (searchParams?.get('preview') === 'efecte') {
    return (
      <ErrorBoundary>
        <Suspense fallback={<p style={{ padding: '24px' }}>Se încarcă previzualizarea...</p>}>
          <EffectsGallery />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (searchParams?.get('demo') === 'set1') {
    return <DemoApp />;
  }

  return (
    <ErrorBoundary>
      <AuthProvider>
        <NavigationProvider>
          <Router />
        </NavigationProvider>
        <LongPressEmoteOverlay />
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
