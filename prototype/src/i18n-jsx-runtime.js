import { Fragment, jsx as reactJsx, jsxs as reactJsxs } from '../node_modules/react/jsx-runtime.js';
import { translateProps } from './i18n.js';

export { Fragment };
export const jsx = (type, props, key) => reactJsx(type, translateProps(props), key);
export const jsxs = (type, props, key) => reactJsxs(type, translateProps(props), key);
