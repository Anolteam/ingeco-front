import { useState, type KeyboardEvent } from 'react';
import { Search } from 'lucide-react';
import { useAddressSuggestions } from '../../hooks/useAddressSuggestions';
import type { AdresseSuggestion } from '../../types/mobilite';
import { Badge } from '../ui';

export interface AddressAutocompleteInputProps {
  id: string;
  label: string;
  hideLabel?: boolean;
  leadingSearchIcon?: boolean;
  overlayStyle?: boolean;
  value: string;
  placeholder?: string;
  required?: boolean;
  onChange: (nextValue: string) => void;
  onSelectSuggestion?: (suggestion: AdresseSuggestion) => void;
}

export function AddressAutocompleteInput({
  id,
  label,
  hideLabel = false,
  leadingSearchIcon = false,
  overlayStyle = false,
  value,
  placeholder,
  required = false,
  onChange,
  onSelectSuggestion,
}: AddressAutocompleteInputProps) {
  const { suggestions, loading, isOpen, activeIndex, setActiveIndex, open, close } =
    useAddressSuggestions(value);
  const [focused, setFocused] = useState(false);
  const listboxId = `${id}-suggestions`;
  const showDropdown = isOpen && suggestions.length > 0;

  const choose = (suggestion: AdresseSuggestion) => {
    onChange(suggestion.label);
    onSelectSuggestion?.(suggestion);
    close();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown) {
      if (event.key === 'ArrowDown') {
        open();
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex(activeIndex < suggestions.length - 1 ? activeIndex + 1 : 0);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex(activeIndex > 0 ? activeIndex - 1 : suggestions.length - 1);
    } else if (event.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
      event.preventDefault();
      choose(suggestions[activeIndex]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      close();
    }
  };

  return (
    <div className={hideLabel ? 'relative' : 'relative space-y-1.5'}>
      <div className={hideLabel ? 'sr-only' : 'flex items-center gap-1'}>
        <label htmlFor={id} className="block text-sm font-semibold text-ink">
          {label}
        </label>
        {required && !hideLabel && (
          <span className="text-danger text-sm font-semibold" aria-hidden="true">
            *
          </span>
        )}
      </div>
      <div className="relative flex items-center">
        {leadingSearchIcon && (
          <Search
            size={18}
            strokeWidth={1.75}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 text-ink-muted"
          />
        )}
        <input
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={showDropdown ? listboxId : undefined}
          aria-activedescendant={
            showDropdown && activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined
          }
          autoComplete="off"
          required={required}
          value={value}
          placeholder={placeholder}
          onFocus={() => {
            setFocused(true);
            open();
          }}
          onClick={() => {
            if (!isOpen) open();
          }}
          onBlur={() => {
            setFocused(false);
            close();
          }}
          onChange={(e) => {
            onChange(e.target.value);
            if (!isOpen) open();
          }}
          onKeyDown={handleKeyDown}
          className={[
            'min-h-[var(--field-height)] w-full border text-base text-ink placeholder:text-ink-muted',
            'transition-[border-color,background-color] duration-[var(--transition-duration)] ease-[var(--transition-easing)]',
            'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
            overlayStyle
              ? 'rounded-full bg-surface-100 shadow-soft'
              : 'rounded-[var(--field-radius)] bg-[var(--field-bg)] shadow-soft',
            leadingSearchIcon ? 'pl-11 pr-4 py-2.5' : 'px-4 py-2',
            focused ? 'border-brand' : 'border-[var(--field-border)]',
          ].join(' ')}
        />
      </div>

      {showDropdown && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={`Propositions (${id})`}
          className="absolute left-0 right-0 z-[var(--z-dropdown)] mt-1 max-h-60 overflow-y-auto rounded-md border border-border bg-surface-100 py-1"
        >
          {suggestions.map((item, idx) => {
            const isHighlighted = idx === activeIndex;
            return (
              <li
                key={`${item.label}-${idx}`}
                id={`${id}-option-${idx}`}
                role="option"
                aria-selected={isHighlighted}
                onMouseDown={(e) => {
                  e.preventDefault();
                }}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => choose(item)}
                className={[
                  'flex min-h-[44px] cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm transition-colors duration-[var(--transition-duration)]',
                  isHighlighted ? 'bg-brand-soft text-ink' : 'text-ink hover:bg-surface-200',
                ].join(' ')}
              >
                <span className="font-medium">{item.label}</span>
                <Badge tone="neutral" className="shrink-0 tabular-nums">
                  {item.code_postal ? `${item.code_postal} ` : ''}
                  {item.commune}
                </Badge>
              </li>
            );
          })}
          {loading && (
            <li
              aria-hidden="true"
              className="border-t border-border px-3 py-1.5 text-xs text-ink-muted"
            >
              Recherche d&apos;autres adresses en cours…
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
