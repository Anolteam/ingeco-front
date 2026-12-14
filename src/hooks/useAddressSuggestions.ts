import { useEffect, useState } from 'react';
import { filterLocalAddresses, mergeAddressSuggestions } from '../services/addressCatalog';
import { mobiliteService } from '../services/mobiliteService';
import type { AdresseSuggestion } from '../types/mobilite';

const SUGGEST_DEBOUNCE_MS = 150;
const MAX_SUGGESTIONS = 8;

export function useAddressSuggestions(query: string) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [remoteSuggestions, setRemoteSuggestions] = useState<AdresseSuggestion[]>([]);
  const [loading, setLoading] = useState(false);

  const localMatches = filterLocalAddresses(query, MAX_SUGGESTIONS);
  const suggestions = mergeAddressSuggestions(remoteSuggestions, localMatches, MAX_SUGGESTIONS);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    const trimmed = query.trim();
    const timer = setTimeout(() => {
      setLoading(true);
      void mobiliteService
        .suggestAddresses(trimmed, MAX_SUGGESTIONS)
        .then((items) => {
          if (!cancelled) {
            setRemoteSuggestions(items);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setRemoteSuggestions([]);
          }
        })
        .finally(() => {
          if (!cancelled) {
            setLoading(false);
          }
        });
    }, SUGGEST_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, isOpen]);

  const open = () => {
    setIsOpen(true);
    setActiveIndex(-1);
  };

  const close = () => {
    setIsOpen(false);
    setActiveIndex(-1);
  };

  return {
    suggestions,
    loading,
    isOpen,
    activeIndex,
    setActiveIndex,
    open,
    close,
  };
}
