import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { getSetById } from '../lib/content-loader';
import { getStickerCollection, hasSeenEmoteTip } from '../lib/stickerCollection';
import { buildProgressKey, markExerciseCompleted, markOpenTextSelfCheck } from '../lib/progress';
import { LongPressEmoteOverlay } from './LongPressEmoteOverlay';

function dispatchPointer(
  target: EventTarget,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  opts: {
    clientX?: number;
    clientY?: number;
    pointerId?: number;
    button?: number;
    pointerType?: string;
  } = {},
) {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: opts.clientX ?? 200,
    clientY: opts.clientY ?? 200,
    button: opts.button ?? 0,
  });
  Object.defineProperty(event, 'pointerId', { value: opts.pointerId ?? 1 });
  Object.defineProperty(event, 'pointerType', { value: opts.pointerType ?? 'mouse' });
  act(() => {
    target.dispatchEvent(event);
  });
}

function completeAuthoredSet(setId: string) {
  const set = getSetById(setId);
  const key = buildProgressKey('ortograme', set.id);
  for (const ex of set.exercises) {
    if (ex.responseMode === 'openText') markOpenTextSelfCheck(key, ex.id, true);
    else markExerciseCompleted(key, ex.id);
  }
}

describe('LongPressEmoteOverlay', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('nu deschide roata de emote-uri la o apasare scurta (< 480ms)', () => {
    render(
      <div>
        <div data-testid="canvas">Zona liberă</div>
        <LongPressEmoteOverlay />
      </div>,
    );

    const canvas = screen.getByTestId('canvas');
    dispatchPointer(canvas, 'pointerdown', { clientX: 220, clientY: 220 });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    dispatchPointer(canvas, 'pointerup', { clientX: 220, clientY: 220 });

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(screen.queryByRole('dialog', { name: /alege un emote/i })).not.toBeInTheDocument();
    expect(document.querySelector('img')).toBeNull();
  });

  it('cand nu sunt exercitii terminate, toate stickerele din roata sunt blocate si afiseaza indiciul de deblocare', () => {
    const totalStickers = getStickerCollection().length;
    expect(totalStickers).toBe(9);
    render(
      <div>
        <div data-testid="canvas">Zona liberă</div>
        <LongPressEmoteOverlay />
      </div>,
    );

    const canvas = screen.getByTestId('canvas');
    dispatchPointer(canvas, 'pointerdown', { clientX: 240, clientY: 260 });
    act(() => {
      vi.advanceTimersByTime(480);
    });
    dispatchPointer(canvas, 'pointerup', { clientX: 240, clientY: 260 });

    expect(screen.getByRole('dialog', { name: /alege un emote/i })).toBeInTheDocument();
    expect(screen.queryAllByRole('button', { name: /^trimite emote/i })).toHaveLength(0);
    expect(screen.getAllByRole('button', { name: /\(blocat/i })).toHaveLength(totalStickers);

    const lockedFrogo = screen.getByRole('button', { name: /frogo-gnom \(blocat/i });
    fireEvent.click(lockedFrogo);

    // Roata ramane deschisa cu indiciul de deblocare si nu lanseaza emotul blocat
    expect(screen.getByRole('dialog', { name: /alege un emote/i })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/termină 100% setul „î și â”/i);

    fireEvent.click(screen.getByRole('button', { name: /închide emote-urile/i }));
    expect(document.querySelector('img[src="/mascots/frogo-gnom-celebrate.png"]')).toBeNull();
  });

  it('dupa terminarea setului 1 la 100%, deblocheaza Frogo-Gnom (restul blocate) si permite lansarea lui', () => {
    completeAuthoredSet('set-01-i-a-circumflex');

    render(
      <div>
        <div data-testid="canvas">Zona liberă</div>
        <LongPressEmoteOverlay />
      </div>,
    );

    const canvas = screen.getByTestId('canvas');
    dispatchPointer(canvas, 'pointerdown', { clientX: 240, clientY: 260 });
    act(() => {
      vi.advanceTimersByTime(480);
    });
    dispatchPointer(canvas, 'pointerup', { clientX: 240, clientY: 260 });

    expect(screen.getByRole('button', { name: /^trimite emote frogo-gnom$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /pepenele vesel \(blocat/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /cățelul cu coif \(blocat/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^trimite emote frogo-gnom$/i }));
    expect(screen.queryByRole('dialog', { name: /alege un emote/i })).not.toBeInTheDocument();

    const floatingSticker = document.querySelector('img[src="/mascots/frogo-gnom-celebrate.png"]');
    expect(floatingSticker).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(document.querySelector('img[src="/mascots/frogo-gnom-celebrate.png"]')).toBeNull();
  });

  it('nu deschide roata cand se tine apasat pe un buton interactiv', () => {
    render(
      <div>
        <button type="button">Buton exercițiu</button>
        <LongPressEmoteOverlay />
      </div>,
    );

    const btn = screen.getByRole('button', { name: /buton exercițiu/i });
    dispatchPointer(btn, 'pointerdown', { clientX: 150, clientY: 150 });
    act(() => {
      vi.advanceTimersByTime(550);
    });

    expect(screen.queryByRole('dialog', { name: /alege un emote/i })).not.toBeInTheDocument();
  });

  it('anuleaza apasarea lunga daca degetul sau cursorul se misca mai mult de 12px (scroll)', () => {
    render(
      <div>
        <div data-testid="canvas">Zona liberă</div>
        <LongPressEmoteOverlay />
      </div>,
    );

    const canvas = screen.getByTestId('canvas');
    dispatchPointer(canvas, 'pointerdown', { clientX: 200, clientY: 200 });
    act(() => {
      vi.advanceTimersByTime(200);
    });
    dispatchPointer(canvas, 'pointermove', { clientX: 230, clientY: 200 });
    act(() => {
      vi.advanceTimersByTime(400);
    });

    expect(screen.queryByRole('dialog', { name: /alege un emote/i })).not.toBeInTheDocument();
  });

  it('dupa selectarea unui emote, click-ul scurt face spawn timp de 1s, apoi necesita din nou apasare lunga', () => {
    completeAuthoredSet('set-01-i-a-circumflex');
    completeAuthoredSet('set-02-m-inainte-de-b-p');

    render(
      <div>
        <div data-testid="canvas">Zona liberă</div>
        <LongPressEmoteOverlay />
      </div>,
    );

    const canvas = screen.getByTestId('canvas');
    // Selecteaza Pepenele Vesel din roata ca emote ales (porneste fereastra de 1000ms)
    dispatchPointer(canvas, 'pointerdown', { clientX: 240, clientY: 260 });
    act(() => {
      vi.advanceTimersByTime(480);
    });
    dispatchPointer(canvas, 'pointerup', { clientX: 240, clientY: 260 });
    fireEvent.click(screen.getByRole('button', { name: /^trimite emote pepenele vesel$/i }));
    expect(document.querySelectorAll('img[src="/mascots/pepene-avatar.png"]')).toHaveLength(1);

    // In interiorul ferestrei de 1s (t = 800ms), un click scurt mai face un spawn
    act(() => {
      vi.advanceTimersByTime(700);
    });
    dispatchPointer(canvas, 'pointerdown', { clientX: 210, clientY: 210 });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    dispatchPointer(canvas, 'pointerup', { clientX: 210, clientY: 210 });
    expect(document.querySelectorAll('img[src="/mascots/pepene-avatar.png"]')).toHaveLength(2);

    // Dupa ce expira fereastra de 1s (si emoturile plutitoare dispar), click-ul scurt nu mai face spawn
    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(document.querySelector('img[src="/mascots/pepene-avatar.png"]')).toBeNull();

    dispatchPointer(canvas, 'pointerdown', { clientX: 210, clientY: 210 });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    dispatchPointer(canvas, 'pointerup', { clientX: 210, clientY: 210 });
    expect(screen.queryByRole('dialog', { name: /alege un emote/i })).not.toBeInTheDocument();
    expect(document.querySelector('img[src="/mascots/pepene-avatar.png"]')).toBeNull();

    // O noua apasare lunga redeschide roata pentru selectie
    dispatchPointer(canvas, 'pointerdown', { clientX: 240, clientY: 260 });
    act(() => {
      vi.advanceTimersByTime(480);
    });
    dispatchPointer(canvas, 'pointerup', { clientX: 240, clientY: 260 });
    expect(screen.getByRole('dialog', { name: /alege un emote/i })).toBeInTheDocument();
  });

  it('inchiderea rotii cu click pe fundal nu declanseaza un emote rapid', () => {
    completeAuthoredSet('set-01-i-a-circumflex');

    render(
      <div>
        <div data-testid="canvas">Zona liberă</div>
        <LongPressEmoteOverlay />
      </div>,
    );

    const canvas = screen.getByTestId('canvas');
    dispatchPointer(canvas, 'pointerdown', { clientX: 240, clientY: 260 });
    act(() => {
      vi.advanceTimersByTime(480);
    });
    dispatchPointer(canvas, 'pointerup', { clientX: 240, clientY: 260 });
    expect(screen.getByRole('dialog', { name: /alege un emote/i })).toBeInTheDocument();

    // Simuleaza pointerdown + click pe canvas/backdrop in timp ce roata e deja deschisa
    dispatchPointer(canvas, 'pointerdown', { clientX: 50, clientY: 50 });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    dispatchPointer(canvas, 'pointerup', { clientX: 50, clientY: 50 });

    const backdrop = document.querySelector('[data-emote-ignore="true"]');
    expect(backdrop).not.toBeNull();
    if (backdrop) fireEvent.click(backdrop);

    expect(screen.queryByRole('dialog', { name: /alege un emote/i })).not.toBeInTheDocument();
    expect(document.querySelector('img[src="/mascots/frogo-gnom-celebrate.png"]')).toBeNull();
  });

  it('cand nu sunt stickere deblocate, nu afiseaza butonul Emoji-uri sau mesajul de ghidare', () => {
    render(
      <div>
        <div data-testid="canvas">Zona liberă</div>
        <LongPressEmoteOverlay />
      </div>,
    );

    expect(screen.queryByRole('button', { name: /alege un emoji/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/cum folosești emoji-urile/i)).not.toBeInTheDocument();
  });

  it('cand exista stickere deblocate, afiseaza tinta interactiva cu mesajul plutitor si permite apasarea scurta apoi lunga direct pe tinta', () => {
    completeAuthoredSet('set-01-i-a-circumflex');

    render(
      <div>
        <div data-testid="canvas">Zona liberă</div>
        <LongPressEmoteOverlay />
      </div>,
    );

    const bubble = screen.getByLabelText(/cum folosești emoji-urile/i);
    const target = screen.getByRole('button', { name: /țintă interactivă/i });
    expect(bubble).toBeInTheDocument();
    expect(bubble).toHaveTextContent(/încearcă emoji-urile!/i);
    expect(screen.getByRole('button', { name: /alege un emoji \(1 din 9 deblocate\)/i })).toBeInTheDocument();

    // Apasare scurta pe tinta nu lanseaza fara selectie si ghideaza utilizatorul sa tina apasat
    dispatchPointer(target, 'pointerdown', { clientX: 600, clientY: 320 });
    act(() => {
      vi.advanceTimersByTime(200);
    });
    dispatchPointer(target, 'pointerup', { clientX: 600, clientY: 320 });

    expect(document.querySelector('img[src="/mascots/frogo-gnom-celebrate.png"]')).toBeNull();
    expect(screen.getByLabelText(/cum folosești emoji-urile/i)).toHaveTextContent(/ține apăsat puțin mai mult!/i);
    expect(hasSeenEmoteTip()).toBe(false);

    // Apasare lunga direct pe tinta deschide roata si marcheaza ghidul ca vazut
    dispatchPointer(target, 'pointerdown', { clientX: 600, clientY: 320 });
    act(() => {
      vi.advanceTimersByTime(480);
    });
    dispatchPointer(target, 'pointerup', { clientX: 600, clientY: 320 });

    expect(screen.getByRole('dialog', { name: /alege un emote/i })).toBeInTheDocument();
    expect(screen.queryByLabelText(/cum folosești emoji-urile/i)).not.toBeInTheDocument();
    expect(hasSeenEmoteTip()).toBe(true);
  });

  it('butonul de inchidere de pe mesajul tintei ascunde ghidul fara a deschide roata', () => {
    completeAuthoredSet('set-01-i-a-circumflex');

    render(
      <div>
        <div data-testid="canvas">Zona liberă</div>
        <LongPressEmoteOverlay />
      </div>,
    );

    expect(screen.getByLabelText(/cum folosești emoji-urile/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /țintă interactivă/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /închide ghidul/i }));

    expect(screen.queryByLabelText(/cum folosești emoji-urile/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /țintă interactivă/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /alege un emote/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /alege un emoji/i })).toBeInTheDocument();
    expect(hasSeenEmoteTip()).toBe(true);
  });
});
