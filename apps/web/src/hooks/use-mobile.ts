import { useSyncExternalStore } from 'react';

function watch(notify: () => void) {
  const media = matchMedia('(max-width: 767px)');
  media.addEventListener('change', notify);
  return () => media.removeEventListener('change', notify);
}
export function useIsMobile() {
  return useSyncExternalStore(
    watch,
    () => matchMedia('(max-width: 767px)').matches,
    () => false,
  );
}
