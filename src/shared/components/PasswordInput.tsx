import { Eye, EyeOff } from 'lucide-react';
import { Input } from '@heroui/react';
import { useState } from 'react';

interface PasswordInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  autoComplete?: string;
  id?: string;
  name?: string;
  maxLength?: number;
}

export function PasswordInput({
  value,
  onChange,
  placeholder = '••••••••',
  disabled = false,
  autoComplete,
  id,
  name,
  maxLength,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative w-full">
      <Input
        id={id}
        name={name}
        type={visible ? 'text' : 'password'}
        value={value}
        disabled={disabled}
        maxLength={maxLength}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className="w-full pr-11"
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        tabIndex={0}
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-pressed={visible}
        disabled={disabled}
        onClick={() => setVisible((prev) => !prev)}
        className="group absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[var(--muted)] transition-all duration-200 hover:bg-[#FFC93C]/20 hover:text-[var(--foreground)] active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC93C] disabled:opacity-40"
      >
        <span
          className={`pointer-events-none absolute inset-0 rounded-md bg-[#FFC93C]/25 transition-all duration-300 ease-out ${
            visible ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
          }`}
        />
        <span className="relative flex h-4 w-4 items-center justify-center">
          <Eye
            className={`absolute h-4 w-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              visible ? 'scale-0 rotate-90 opacity-0' : 'scale-100 rotate-0 opacity-100'
            }`}
          />
          <EyeOff
            className={`absolute h-4 w-4 text-[#b38600] dark:text-[#FFC93C] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              visible ? 'scale-100 rotate-0 opacity-100' : 'scale-0 -rotate-90 opacity-0'
            }`}
          />
        </span>
      </button>
    </div>
  );
}
