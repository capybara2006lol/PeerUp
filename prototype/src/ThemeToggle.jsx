import { Moon, Sun } from '@phosphor-icons/react';
import { t } from './i18n.js';
import { setTheme, useTheme } from './theme.js';

export function ThemeToggle() {
  const theme = useTheme();
  const isDark = theme === 'dark';
  const label = t(isDark ? 'Включить светлую тему' : 'Включить тёмную тему');
  return <button
    type="button"
    className="theme-toggle"
    aria-label={label}
    title={label}
    aria-pressed={isDark}
    onClick={() => setTheme(isDark ? 'light' : 'dark')}
  >{isDark ? <Sun size={21} weight="bold" aria-hidden="true"/> : <Moon size={21} weight="bold" aria-hidden="true"/>}</button>;
}
