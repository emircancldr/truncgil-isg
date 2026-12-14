import { useEffect, useRef } from "react";

/** A checkbox that can also show that only some of what it stands for is ticked. */
export function PickBox({
  label,
  checked,
  some = false,
  disabled,
  onChange,
}: {
  /** Names the box for screen readers; leave out inside a visible label. */
  label?: string;
  checked: boolean;
  some?: boolean;
  disabled?: boolean;
  onChange: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = some && !checked;
  }, [some, checked]);
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={label}
      checked={checked}
      disabled={disabled}
      onChange={onChange}
      className="size-4 shrink-0 align-middle accent-primary disabled:opacity-40"
    />
  );
}
