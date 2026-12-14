import { useState } from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PinPad } from './PinPad';

function ControlledPinPad() {
  const [pin, setPin] = useState('');
  return <PinPad value={pin} onChange={setPin} label="PIN elev" />;
}

describe('PinPad', () => {
  it('permite apasarea cifrelor pana la 4 cifre, stergere si curatare', async () => {
    const user = userEvent.setup();
    render(<ControlledPinPad />);

    const input = screen.getByLabelText('PIN elev') as HTMLInputElement;
    expect(input.type).toBe('password');

    await user.click(screen.getByRole('button', { name: '1' }));
    await user.click(screen.getByRole('button', { name: '2' }));
    await user.click(screen.getByRole('button', { name: '3' }));
    await user.click(screen.getByRole('button', { name: '4' }));
    expect(input.value).toBe('1234');

    // A 5-a cifra nu se adauga cand maxLength=4
    expect(screen.getByRole('button', { name: '5' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /șterge ultima cifră/i }));
    expect(input.value).toBe('123');

    await user.click(screen.getByRole('button', { name: /^șterge$/i }));
    expect(input.value).toBe('');
  });

  it('comuta vizibilitatea PIN-ului si filtreaza literele tastate', async () => {
    const user = userEvent.setup();
    render(<ControlledPinPad />);

    const input = screen.getByLabelText('PIN elev') as HTMLInputElement;
    await user.type(input, '1a2b');
    expect(input.value).toBe('12');

    await user.click(screen.getByRole('button', { name: /arată/i }));
    expect(input.type).toBe('text');
  });
});
