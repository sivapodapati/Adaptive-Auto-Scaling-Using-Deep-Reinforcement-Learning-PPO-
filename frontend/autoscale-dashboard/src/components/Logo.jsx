import logoUrl from '../assets/logo.svg';
import { APP } from '../config';

export default function Logo() {
  return (
    <div className="flex items-center gap-3">
      <img src={logoUrl} alt="" width="36" height="36" className="h-9 w-9 shrink-0" />
      <div className="min-w-0 leading-tight">
        <p className="truncate text-[15px] font-bold text-ink-100">{APP.name}</p>
        <p className="truncate text-xs text-ink-500">{APP.subtitle}</p>
      </div>
    </div>
  );
}
