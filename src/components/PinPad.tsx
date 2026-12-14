import { useId, useState } from 'react';
import styles from './PinPad.module.css';

interface PinPadProps {
  value: string;
  onChange: (next: string) => void;
  label: string;
  disabled?: boolean;
  placeholder?: string;
  maxLength?: number;
}

const PAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function PinPad({
  value,
  onChange,
  label,
  disabled = false,
  placeholder = '4 cifre',
  maxLength = 4,
}: PinPadProps) {
  const inputId = useId();
  const [showPin, setShowPin] = useState(false);

  const sanitize = (raw: string) => raw.replace(/\D/g, '').slice(0, maxLength);

  function handleDigitPress(digit: string) {
    if (disabled || value.length >= maxLength) return;
    onChange(sanitize(value + digit));
  }

  function handleBackspace() {
    if (disabled || value.length === 0) return;
    onChange(value.slice(0, -1));
  }

  function handleClear() {
    if (disabled || value.length === 0) return;
    onChange('');
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.labelRow}>
        <label htmlFor={inputId} className={styles.label}>
          {label}
        </label>
        <button
          type="button"
          className={styles.toggleButton}
          disabled={disabled}
          onClick={() => setShowPin((prev) => !prev)}
        >
          {showPin ? 'Ascunde' : 'Arată'}
        </button>
      </div>

      <div className={styles.pinBoxes} aria-hidden="true">
        {Array.from({ length: maxLength }, (_, idx) => {
          const char = value[idx];
          const filled = char !== undefined;
          return (
            <span key={idx} className={filled ? styles.pinSlotFilled : styles.pinSlot}>
              {filled ? (showPin ? char : '●') : ''}
            </span>
          );
        })}
      </div>

      <input
        id={inputId}
        type={showPin ? 'text' : 'password'}
        inputMode="numeric"
        maxLength={maxLength}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
        className={styles.pinInput}
        onChange={(e) => onChange(sanitize(e.target.value))}
      />

      <div className={styles.keypad} role="group" aria-label="Tastatură numerică PIN">
        {PAD_DIGITS.map((digit) => (
          <button
            key={digit}
            type="button"
            className={styles.keyButton}
            disabled={disabled || value.length >= maxLength}
            onClick={() => handleDigitPress(digit)}
          >
            {digit}
          </button>
        ))}
        <button
          type="button"
          className={styles.actionKey}
          disabled={disabled || value.length === 0}
          onClick={handleClear}
        >
          Șterge
        </button>
        <button
          type="button"
          className={styles.keyButton}
          disabled={disabled || value.length >= maxLength}
          onClick={() => handleDigitPress('0')}
        >
          0
        </button>
        <button
          type="button"
          className={styles.actionKey}
          aria-label="Șterge ultima cifră"
          disabled={disabled || value.length === 0}
          onClick={handleBackspace}
        >
          ⌫
        </button>
      </div>
    </div>
  );
}
