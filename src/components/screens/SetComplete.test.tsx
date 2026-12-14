import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NavigationProvider, useNavigation, type Screen } from '../../lib/navigation';
import { getSetById } from '../../lib/content-loader';
import { getStickerCollection } from '../../lib/stickerCollection';
import { buildProgressKey, markExerciseCompleted, markOpenTextSelfCheck } from '../../lib/progress';
import { SetComplete } from './SetComplete';

function CurrentScreenProbe() {
  const navigation = useNavigation();
  return <p data-testid="current">{JSON.stringify(navigation.current)}</p>;
}

const initialStack: Screen[] = [
  { name: 'home' },
  { name: 'ortogrameHome' },
  { name: 'setDetail', setId: 'set-06-sa-sau-ia-iau' },
  { name: 'setComplete', setId: 'set-06-sa-sau-ia-iau' },
];

describe('SetComplete', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('afiseaza un titlu de felicitare si procentul de completare', () => {
    render(<NavigationProvider initialStack={initialStack}><SetComplete /></NavigationProvider>);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByText(/% completat/)).toBeInTheDocument();
  });

  it('afiseaza componenta de mascota si motivul stampila', () => {
    const { container } = render(<NavigationProvider initialStack={initialStack}><SetComplete /></NavigationProvider>);
    expect(container.querySelector('video')).not.toBeNull();
    expect(screen.getByText(/bravo/i)).toBeInTheDocument();
  });

  it('butonul "Inapoi la traseu" revine la OrtogrameHome, sarind peste SetDetail', async () => {
    const user = userEvent.setup();
    render(
      <NavigationProvider initialStack={initialStack}>
        <SetComplete />
        <CurrentScreenProbe />
      </NavigationProvider>,
    );
    await user.click(screen.getByRole('button', { name: /înapoi la traseu/i }));
    expect(screen.getByTestId('current')).toHaveTextContent('"name":"ortogrameHome"');
  });

  it('afiseaza stickerul deblocat cand un set cu personaj are 100% progres, dar nu la 0%', () => {
    const set1Stack: Screen[] = [
      { name: 'home' },
      { name: 'ortogrameHome' },
      { name: 'setDetail', setId: 'set-01-i-a-circumflex' },
      { name: 'setComplete', setId: 'set-01-i-a-circumflex' },
    ];
    const { unmount } = render(<NavigationProvider initialStack={set1Stack}><SetComplete /></NavigationProvider>);
    expect(screen.queryByText(/ai deblocat stickerul/i)).not.toBeInTheDocument();
    unmount();

    const set1 = getSetById('set-01-i-a-circumflex');
    const key = buildProgressKey('ortograme', set1.id);
    for (const ex of set1.exercises) {
      if (ex.responseMode === 'openText') markOpenTextSelfCheck(key, ex.id, true);
      else markExerciseCompleted(key, ex.id);
    }

    render(<NavigationProvider initialStack={set1Stack}><SetComplete /></NavigationProvider>);
    expect(screen.getByText(/ai deblocat stickerul:/i)).toHaveTextContent('Frogo-Gnom');
  });

  it('la 100% afiseaza vitrina cu tagline, progresul colectiei, urmatorul sticker si buton interactiv de sarbatorire', async () => {
    const user = userEvent.setup();
    const set1Stack: Screen[] = [
      { name: 'home' },
      { name: 'ortogrameHome' },
      { name: 'setDetail', setId: 'set-01-i-a-circumflex' },
      { name: 'setComplete', setId: 'set-01-i-a-circumflex' },
    ];
    const set1 = getSetById('set-01-i-a-circumflex');
    const key = buildProgressKey('ortograme', set1.id);
    for (const ex of set1.exercises) {
      if (ex.responseMode === 'openText') markOpenTextSelfCheck(key, ex.id, true);
      else markExerciseCompleted(key, ex.id);
    }

    const totalStickers = getStickerCollection().length;
    render(<NavigationProvider initialStack={set1Stack}><SetComplete /></NavigationProvider>);
    expect(screen.getByText(/păzește regulile cu pălăria lui roșie\./i)).toBeInTheDocument();
    expect(screen.getByText(/colecția ta:/i)).toHaveTextContent(`1 / ${totalStickers} stickere`);
    expect(screen.getByText(/următorul sticker:/i)).toHaveTextContent('Pepenele Vesel');

    const replayBtn = screen.getByRole('button', { name: /sărbătorește din nou cu frogo-gnom/i });
    await user.click(replayBtn);
    expect(screen.getByText(/ai deblocat stickerul:/i)).toHaveTextContent('Frogo-Gnom');
  });

  it('la 0% pe un set cu personaj afiseaza teaser motivant fara a pretinde deblocarea', () => {
    const set1Stack: Screen[] = [
      { name: 'home' },
      { name: 'ortogrameHome' },
      { name: 'setDetail', setId: 'set-01-i-a-circumflex' },
      { name: 'setComplete', setId: 'set-01-i-a-circumflex' },
    ];
    render(<NavigationProvider initialStack={set1Stack}><SetComplete /></NavigationProvider>);
    expect(screen.queryByText(/ai deblocat stickerul/i)).not.toBeInTheDocument();
    expect(screen.getByText(/ești aproape! ajungi la 100%/i)).toHaveTextContent('Frogo-Gnom');
  });
});
