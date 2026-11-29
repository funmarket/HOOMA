import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export type HoomaSelectOption<Value extends string = string> = {
  readonly value: Value;
  readonly label: string;
  readonly description?: string;
};

export function HoomaSelect<Value extends string>({
  id,
  label,
  value,
  options,
  disabled = false,
  onChange,
}: {
  readonly id?: string;
  readonly label: string;
  readonly value: Value;
  readonly options: readonly HoomaSelectOption<Value>[];
  readonly disabled?: boolean;
  readonly onChange: (next: Value) => void;
}) {
  const generatedId = useId();
  const triggerId = id ?? generatedId;
  const labelId = `${triggerId}-label`;
  const listId = `${triggerId}-options`;
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typeahead = useRef({ query: "", at: 0 });
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const selected = options.findIndex((option) => option.value === value);
  const renderedOpen = open && !disabled && options.length > 0;
  const active = Math.min(highlighted, options.length - 1);

  useEffect(() => {
    if (!renderedOpen) return;
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [renderedOpen]);

  useEffect(() => {
    list.current?.children[active]?.scrollIntoView?.({ block: "nearest" });
  }, [active, renderedOpen]);

  function choose(index: number) {
    const option = options[index];
    if (option && option.value !== value) onChange(option.value);
    setOpen(false);
    trigger.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!options.length) return;
    const { key } = event;
    if (key === "Escape" && renderedOpen) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    } else if (key === "ArrowDown" || key === "ArrowUp" || key === "Home" || key === "End") {
      event.preventDefault();
      const start = renderedOpen ? active : Math.max(0, selected);
      const next =
        key === "Home"
          ? 0
          : key === "End"
            ? options.length - 1
            : renderedOpen
              ? start + (key === "ArrowDown" ? 1 : -1)
              : start;
      setHighlighted(Math.max(0, Math.min(options.length - 1, next)));
      setOpen(true);
    } else if ((key === "Enter" || key === " ") && renderedOpen) {
      event.preventDefault();
      choose(active);
    } else if (
      key.length === 1 &&
      key !== " " &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      const now = Date.now();
      const previous = typeahead.current;
      const query = (now - previous.at < 650 ? previous.query : "") + key.toLocaleLowerCase();
      const candidate = options.findIndex((option) =>
        option.label.toLocaleLowerCase().startsWith(query),
      );
      typeahead.current = { query, at: now };
      if (candidate >= 0) {
        event.preventDefault();
        setHighlighted(candidate);
        setOpen(true);
      }
    }
  }

  return (
    <div ref={root} className="hooma-select">
      <label id={labelId} htmlFor={triggerId}>
        {label}
      </label>
      <button
        type="button"
        id={triggerId}
        ref={trigger}
        className="hooma-select__trigger"
        role="combobox"
        aria-labelledby={labelId}
        aria-expanded={renderedOpen}
        aria-controls={renderedOpen ? listId : undefined}
        aria-activedescendant={renderedOpen ? `${listId}-${active}` : undefined}
        disabled={disabled || !options.length}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        onClick={() => {
          setHighlighted(Math.max(0, selected));
          setOpen(!renderedOpen);
        }}
      >
        <span>{options[selected]?.label ?? options[0]?.label ?? "—"}</span>
        <svg
          aria-hidden="true"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {renderedOpen ? (
        <ul
          ref={list}
          className="hooma-select__list"
          id={listId}
          role="listbox"
          aria-labelledby={labelId}
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${listId}-${index}`}
              role="option"
              className="hooma-select__option"
              aria-selected={option.value === value}
              data-highlighted={index === active}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setHighlighted(index)}
              onClick={() => choose(index)}
            >
              <span>{option.label}</span>
              {option.description ? <small>{option.description}</small> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
