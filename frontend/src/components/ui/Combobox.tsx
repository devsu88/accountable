import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import styles from "./Combobox.module.css";

export interface ComboOption {
  id: number;
  label: string;
  hint?: string;
}

interface Props {
  id?: string;
  value: number | null;
  onChange: (id: number | null) => void;
  options: ComboOption[];
  placeholder: string;
  /** When given, the list starts with this choice, which sets the value to nothing. */
  clearLabel?: string;
  disabled?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  onBlur?: () => void;
}

/** A picker you can search: type to narrow the list, arrow keys to move, Enter to choose. */
export function Combobox({ id, value, onChange, options, placeholder, clearLabel, disabled, onBlur, ...aria }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const activeRef = useRef<HTMLLIElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = options.filter((o) => `${o.label} ${o.hint ?? ""}`.toLowerCase().includes(q));
    return clearLabel && !q
      ? [{ id: null, label: clearLabel } as { id: number | null; label: string; hint?: string }, ...matches]
      : matches;
  }, [options, query, clearLabel]);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const selected = options.find((o) => o.id === value);

  const choose = (optionId: number | null) => {
    onChange(optionId);
    setOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((a) => Math.min(a + 1, items.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault(); // Enter picks; it must not submit the form behind the list
      if (items[active]) choose(items[active].id);
    }
  };

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setQuery("");
          setActive(0);
        } else onBlur?.();
      }}
    >
      <Popover.Trigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-haspopup="listbox"
          disabled={disabled}
          className={styles.trigger}
          data-empty={!selected}
          {...aria}
        >
          <span>{selected ? selected.label : placeholder}</span>
          <ChevronDown size={16} aria-hidden />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className={styles.content}
          align="start"
          sideOffset={4}
          onKeyDown={onKeyDown}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            searchRef.current?.focus();
          }}
        >
          <div className={styles.search}>
            <Search size={14} aria-hidden />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              placeholder="Search"
              aria-label="Search"
              aria-controls={listId}
              aria-activedescendant={items[active] ? `${listId}-${active}` : undefined}
            />
          </div>
          <ul id={listId} role="listbox" className={styles.list}>
            {items.length === 0 && <li className={styles.none}>Nothing matches</li>}
            {items.map((item, index) => (
              // The keyboard picks options from the search box (arrow keys and Enter, with
              // aria-activedescendant), so options never take focus and need no key handler of their own.
              // eslint-disable-next-line jsx-a11y/click-events-have-key-events
              <li
                key={item.id ?? "none"}
                id={`${listId}-${index}`}
                ref={index === active ? activeRef : undefined}
                role="option"
                aria-selected={item.id === value}
                data-active={index === active}
                className={styles.option}
                onMouseMove={() => setActive(index)}
                onClick={() => choose(item.id)}
              >
                <span>
                  {item.label}
                  {item.hint && <small>{item.hint}</small>}
                </span>
                {item.id === value && <Check size={14} aria-hidden />}
              </li>
            ))}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
