import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { FiCheck, FiChevronDown, FiSearch } from 'react-icons/fi';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  /** Ícono opcional que se muestra a la izquierda de la etiqueta. */
  icon?: ReactNode;
}

interface CustomSelectProps {
  label?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
}

export function CustomSelect({
  label,
  value,
  options,
  onChange,
  placeholder = 'Seleccionar…',
  searchable,
  searchPlaceholder = 'Buscar por nombre, placa o código…',
  error,
  hint,
  disabled = false,
  required = false,
  className = '',
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const listboxId = `${id}-listbox`;

  const isSearchable = searchable ?? options.length >= 6;
  const selectedOption = options.find((opt) => opt.value === value);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!isSearchable || !q) return options;
    return options.filter((opt) => {
      const hay = `${opt.label} ${opt.description ?? ''} ${opt.value}`.toLowerCase();
      return hay.includes(q);
    });
  }, [options, query, isSearchable]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    if (isSearchable) {
      window.setTimeout(() => searchInputRef.current?.focus(), 20);
    }
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open, isSearchable]);

  useEffect(() => {
    if (open) {
      setHighlightedIndex(filteredOptions.length > 0 ? 0 : -1);
    }
  }, [query, open, filteredOptions.length]);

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

  const close = () => {
    setOpen(false);
    if (isSearchable) triggerRef.current?.focus();
  };

  const handleSelect = (optValue: string) => {
    onChange(optValue);
    close();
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
        setHighlightedIndex((prev) => (prev + 1) % Math.max(filteredOptions.length, 1));
      }
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlightedIndex(Math.max(filteredOptions.length - 1, 0));
      } else {
        setHighlightedIndex((prev) =>
          prev <= 0 ? Math.max(filteredOptions.length - 1, 0) : prev - 1,
        );
      }
      return;
    }
    if (event.key === 'Enter' && open) {
      event.preventDefault();
      const option = filteredOptions[highlightedIndex];
      if (option) handleSelect(option.value);
    }
  };

  return (
    <div ref={containerRef} className={`relative flex flex-col gap-1.5 ${className}`}>
      {label ? (
        <label htmlFor={id} className="text-xs font-medium text-slate-700">
          {label}
          {required ? <span className="ml-0.5 text-red-700">*</span> : null}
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
        <span
          className={`flex min-w-0 items-center gap-2 ${selectedOption ? 'text-slate-900' : 'text-slate-400'}`}
        >
          {selectedOption?.icon ? (
            <span className="shrink-0 text-slate-500" aria-hidden="true">
              {selectedOption.icon}
            </span>
          ) : null}
          <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
        </span>
        <FiChevronDown
          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div className="fleet-select-menu fleet-fade-in absolute top-full left-0 z-40 mt-1 w-full overflow-hidden rounded-md border border-slate-200 bg-white shadow-md">
          {isSearchable ? (
            <div className="border-b border-slate-100 bg-slate-50/70 p-2">
              <div className="relative">
                <FiSearch
                  className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full rounded border border-slate-200 bg-white py-1.5 pr-2.5 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#15803D] focus:outline-none focus:ring-1 focus:ring-[#15803D]/30"
                />
              </div>
            </div>
          ) : null}

          <ul id={listboxId} role="listbox" className="max-h-60 overflow-auto py-1">
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-2.5 text-xs text-slate-500">
                {query.trim() ? 'Sin coincidencias para tu búsqueda' : 'Sin opciones disponibles'}
              </li>
            ) : (
              filteredOptions.map((opt, idx) => {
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
                    <div className="flex min-w-0 items-center gap-2">
                      {opt.icon ? (
                        <span className="shrink-0 text-slate-400" aria-hidden="true">
                          {opt.icon}
                        </span>
                      ) : null}
                      <div className="min-w-0">
                        <div className="truncate">{opt.label}</div>
                        {opt.description ? (
                          <div className="truncate text-[11px] text-slate-400 tabular-nums">
                            {opt.description}
                          </div>
                        ) : null}
                      </div>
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
