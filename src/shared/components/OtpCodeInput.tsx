import { InputOTP, REGEXP_ONLY_DIGITS } from '@heroui/react';

interface OtpCodeInputProps {
  value: string;
  onChange: (value: string) => void;
  isInvalid?: boolean;
  onComplete?: (value: string) => void;
}

export function OtpCodeInput({ value, onChange, isInvalid = false, onComplete }: OtpCodeInputProps) {
  return (
    <div className="flex w-full justify-center py-1">
      <InputOTP
        maxLength={6}
        value={value}
        pattern={REGEXP_ONLY_DIGITS}
        isInvalid={isInvalid}
        onChange={onChange}
        onComplete={onComplete}
        className="w-fit"
      >
        <InputOTP.Group className="gap-2 sm:gap-2.5">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <InputOTP.Slot
              key={index}
              index={index}
              className="h-11 w-10 sm:h-12 sm:w-11 rounded-xl border border-[var(--field-border)] bg-[var(--field-background)] text-lg font-bold text-[var(--foreground)] shadow-xs transition-all data-[active=true]:border-[#FFC93C] data-[active=true]:ring-2 data-[active=true]:ring-[#FFC93C]/40"
            />
          ))}
        </InputOTP.Group>
      </InputOTP>
    </div>
  );
}
