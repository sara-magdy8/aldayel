import * as React from "react";

import { cn } from "@/lib/utils";
import { COUNTRY_CODE, LOCAL_LENGTH, toLocalPhone } from "@/lib/phone";

type PhoneInputProps = Omit<React.ComponentProps<"input">, "value" | "onChange" | "type" | "dir"> & {
  value?: string | null;
  /** Receives the local digits only (no country code), or '' when cleared. */
  onChange: (value: string) => void;
};

/**
 * Phone field with a fixed, non-editable +code prefix (see lib/phone.ts). Only the
 * local digits are stored. Always laid out LTR so the prefix stays on the left.
 */
const PhoneInput = React.forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ value, onChange, className, disabled, readOnly, ...props }, ref) => (
    <div
      dir="ltr"
      className={cn(
        "flex h-10 w-full items-center rounded-md border border-input bg-background text-base ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 md:text-sm",
        (disabled || readOnly) && "bg-muted",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      <span className="select-none border-r border-input px-3 text-muted-foreground" aria-hidden="true">
        +{COUNTRY_CODE}
      </span>
      <input
        ref={ref}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        maxLength={LOCAL_LENGTH}
        disabled={disabled}
        readOnly={readOnly}
        value={toLocalPhone(value)}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, LOCAL_LENGTH))}
        className={cn(
          "h-full min-w-0 flex-1 bg-transparent px-3 text-left outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed",
          className,
        )}
        {...props}
      />
    </div>
  ),
);
PhoneInput.displayName = "PhoneInput";

export { PhoneInput };
