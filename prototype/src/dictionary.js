import translations from './translations.json';
import { translationOverrides } from './translationOverrides.js';

export const dictionary = { ...translations, ...translationOverrides };
