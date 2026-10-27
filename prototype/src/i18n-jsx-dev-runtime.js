import { Fragment, jsxDEV as reactJsxDEV } from '../node_modules/react/jsx-dev-runtime.js';
import { translateProps } from './i18n.js';

export { Fragment };
export const jsxDEV = (type, props, key, isStaticChildren, source, self) =>
  reactJsxDEV(type, translateProps(props), key, isStaticChildren, source, self);
