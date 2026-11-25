import { t } from './i18n.js';
import { useTheme } from './theme.js';
import { useId } from 'react';

export function Logo({ contrast = false }) {
  const theme = useTheme();
  const clipId = useId().replace(/:/g, '');
  const source = contrast || theme === 'dark' ? '/assets/peerup-brand-dark.svg' : '/assets/peerup-brand.svg';
  return <a className="logo" href="/" aria-label={t('PeerUp — главная')}>
    <svg className="logo-graphic" viewBox="0 0 1600 560" width="1600" height="560" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={`${clipId}-tail`}><path d="M324 0H550V345H324Z"/></clipPath>
        <clipPath id={`${clipId}-fixed`}><path d="M0 0H380V560H0Z M550 0H1600V560H550Z"/></clipPath>
      </defs>
      <image className="logo-tail" href={source} width="1600" height="560" clipPath={`url(#${clipId}-tail)`}/>
      <image href={source} width="1600" height="560" clipPath={`url(#${clipId}-fixed)`}/>
    </svg>
  </a>;
}
