import { useEffect } from 'react';
import { APP } from '../config';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP.name}` : APP.name;
  }, [title]);
}
