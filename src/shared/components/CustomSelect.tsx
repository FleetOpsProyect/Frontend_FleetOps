import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { FiCheck, FiChevronDown, FiSearch } from 'react-icons/fi';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

interface CustomSelectProps {
  label?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  /** Shows a text box at the top of the menu that filters the options by label. */
  searchable?: boolean;
  searchPlaceholder?: string;
}

export function CustomSelect({
  label,
  value,
  options,
  onChange,
  placeholder = 'Seleccionar…',
  error,
  hint,
  disabled = false,
  required = false,
  className = '',
  searchable = false,
  searchPlaceholder = 'Buscar…',
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const listboxId = `${id}-listbox`;

  const selectedOption = options.find((opt) => opt.value === value);
  const visibleOptions = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!searchable || !term) return options;
    return options.filter((opt) => opt.label.toLowerCase().includes(term));
  }, [options, query, searchable]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const toggleOpen = () => {
    if (disabled) return;
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        setQuery('');
        const idx = options.findIndex((o) => o.value === value);
        setHighlightedIndex(idx >= 0 ? idx : 0);
      }
      return next;
    });
  };

  // The search box unmounts on close, so focus goes back to the trigger
  const close = () => {
    setOpen(false);
    if (searchable) triggerRef.current?.focus();
  };

  const handleSelect = (optValue: string) => {
    onChange(optValue);
    close();
  };

  const handleQueryChange = (next: string) => {
    setQuery(next);
    setHighlightedIndex(0);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (disabled) return;
    if (event.key === 'Escape') {
      close();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlightedIndex(0);
      } else {
        setHighlightedIndex((prev) => (prev + 1) % Math.max(visibleOptions.length, 1));
      }
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlightedIndex(Math.max(visibleOptions.length - 1, 0));
      } else {
        setHighlightedIndex((prev) => (prev <= 0 ? visibleOptions.length - 1 : prev - 1));
      }
      return;
    }
    // A space is part of the search text, so only Enter selects while searching
    const selectKey = event.key === 'Enter' || (event.key === ' ' && !searchable);
    if (selectKey && open) {
      event.preventDefault();
      const option = visibleOptions[highlightedIndex];
      if (option) handleSelect(option.value);
    }
  };

  return (
    <div ref={containerRef} className={`relative flex flex-col gap-1.5 ${className}`}>
      {label ? (
        <label htmlFor={id} className="text-xs font-medium text-slate-700">
          {label}
          {required ? <span className="text-red-700 ml-0.5">*</span> : null}
        </label>
      ) : null}

      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={toggleOpen}
        onKeyDown={handleKeyDown}
        className={`fleet-select-trigger flex h-9 w-full items-center justify-between gap-2 rounded-md border bg-white px-3 text-left text-sm focus-visible:outline-none disabled:bg-slate-50 disabled:text-slate-500 cursor-pointer ${
          error ? 'border-red-500' : 'border-slate-300'
        }`}
      >
        <span className={`truncate ${selectedOption ? 'text-slate-900' : 'text-slate-400'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <FiChevronDown
          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div className="fleet-fade-in absolute top-full left-0 z-40 mt-1 w-full rounded-md border border-slate-200 bg-white shadow-sm">
          {searchable ? (
            <div className="flex items-center gap-2 border-b border-slate-200 px-3">
              <FiSearch className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                aria-controls={listboxId}
                autoComplete="off"
                className="h-9 w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          ) : null}
        <ul
          id={listboxId}
          role="listbox"
          className="fleet-select-menu max-h-60 overflow-auto py-1"
        >
          {visibleOptions.length === 0 ? (
            <li className="px-3 py-2 text-xs text-slate-500">
              {options.length === 0 ? 'Sin opciones disponibles' : 'Sin coincidencias'}
            </li>
          ) : (
            visibleOptions.map((opt, idx) => {
              const isSelected = opt.value === value;
              return (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  data-highlighted={idx === highlightedIndex}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onClick={() => handleSelect(opt.value)}
                  className="fleet-select-option flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm text-slate-700"
                >
                  <div className="min-w-0">
                    <div className="truncate">{opt.label}</div>
                    {opt.description ? (
                      <div className="truncate text-xs text-slate-500">{opt.description}</div>
                    ) : null}
                  </div>
                  {isSelected ? (
                    <FiCheck className="h-3.5 w-3.5 shrink-0 text-[#15803D]" aria-hidden="true" />
                  ) : null}
                </li>
              );
            })
          )}
        </ul>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}
