/**
 * Hermes (motor de JS de React Native) no trae todo `Intl`. Estos polyfills solo se activan si falta
 * algo, y dan los plurales de @app/i18n. Al agregar un idioma, sumar aquí sus datos de plurales.
 */
import 'react-native-url-polyfill/auto';
import '@formatjs/intl-getcanonicallocales/polyfill.js';
import '@formatjs/intl-locale/polyfill.js';
import '@formatjs/intl-pluralrules/polyfill.js';
import '@formatjs/intl-pluralrules/locale-data/es.js';
import '@formatjs/intl-pluralrules/locale-data/en.js';
