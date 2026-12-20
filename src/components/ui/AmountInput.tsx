"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { INPUT_CLASS } from "@/components/ui/Field";

type Props = {
  /** Submits the plain number (e.g. "2500000") under this name. */
  name: string;
  defaultValue?: number;
  /** Allows a leading "-" (e.g. a wallet that starts in debt). */
  allowNegative?: boolean;
  required?: boolean;
};

/** "2500000" → "2.500.000" (Indonesian thousands separator). */
const groupDigits = (digits: string) =>
  digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/**
 * A whole-Rupiah amount field that shows thousands separators while typing.
 * The visible field is only for display; a hidden input sends the plain
 * number, so the server reads it with `Number()` as before.
 */
export function AmountInput({
  name,
  defaultValue,
  allowNegative = false,
  required,
}: Props) {
  // The plain value: optional "-", then digits only.
  const [raw, setRaw] = useState(
    defaultValue === undefined ? "" : String(defaultValue),
  );
  const inputRef = useRef<HTMLInputElement>(null);
  // Digits left of the caret at the last keystroke; used to put the caret
  // back in the same place once the dots move.
  const caretDigits = useRef<number | null>(null);

  const negative = raw.startsWith("-");
  const shown = (negative ? "-" : "") + groupDigits(raw.replace("-", ""));

  // Before paint, so the caret never visibly jumps to the end.
  useLayoutEffect(() => {
    const input = inputRef.current;
    const wanted = caretDigits.current;
    if (!input || wanted === null) return;
    caretDigits.current = null;
    let pos = input.value.startsWith("-") ? 1 : 0;
    for (let seen = 0; seen < wanted && pos < input.value.length; pos++) {
      if (/\d/.test(input.value[pos])) seen++;
    }
    input.setSelectionRange(pos, pos);
  });

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { value, selectionStart } = e.currentTarget;
    caretDigits.current = value
      .slice(0, selectionStart ?? value.length)
      .replace(/\D/g, "").length;
    const sign = allowNegative && value.trimStart().startsWith("-") ? "-" : "";
    // Digits only, without leading zeros ("007" → "7", but "0" stays).
    const digits = value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
    setRaw(sign + digits);
  }

  return (
    <>
      <input
        ref={inputRef}
        type="text"
        // Phone keypads have no minus key, so a signed field gets the full keyboard.
        inputMode={allowNegative ? "text" : "numeric"}
        autoComplete="off"
        required={required}
        value={shown}
        onChange={onChange}
        className={`${INPUT_CLASS} tabular-nums`}
      />
      <input
        type="hidden"
        name={name}
        value={raw}
      />
    </>
  );
}
