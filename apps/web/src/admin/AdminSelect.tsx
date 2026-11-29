import { HoomaSelect, type HoomaSelectOption } from "@hooma/ui";

export function AdminSelect({
  label,
  value,
  options,
  disabled = false,
  placeholder,
  onChange,
}: {
  readonly label: string;
  readonly value: string;
  readonly options: readonly HoomaSelectOption[];
  readonly disabled?: boolean;
  readonly placeholder: string;
  readonly onChange: (value: string) => void;
}) {
  return (
    <HoomaSelect
      label={label}
      value={value}
      options={[{ value: "", label: placeholder }, ...options]}
      disabled={disabled}
      onChange={onChange}
    />
  );
}
