import type { Messages } from '../types';

export const enUS: Messages = {
  app: {
    name: 'Multi-company Base',
    tagline: 'A foundation for multi-company apps on web, Android and iOS.',
  },
  common: {
    save: 'Save',
    cancel: 'Cancel',
    loading: 'Loading…',
    back: 'Back',
  },
  auth: {
    signIn: 'Sign in',
    signOut: 'Sign out',
    email: 'Email',
    password: 'Password',
    welcome: 'Hi, {name}',
  },
  companies: {
    title: 'My companies',
    empty: "You don't have any companies yet.",
    create: 'Create company',
    name: 'Company name',
    country: 'Country',
    count: '{count, plural, =0 {No companies} one {1 company} other {# companies}}',
    role: {
      owner: 'Owner',
      admin: 'Administrator',
      member: 'Member',
      viewer: 'Read only',
    },
  },
  settings: {
    language: 'Language',
    currency: 'Currency',
    timezone: 'Time zone',
  },
  errors: {
    unexpected: 'Something went wrong. Please try again.',
    auth: {
      required: 'Please sign in.',
      forbidden: "You don't have permission to do this.",
      invalidCredentials: 'Wrong email or password.',
    },
    validation: {
      invalid: 'This value is not valid.',
      tooShort: 'It is too short.',
      tooLong: 'It is too long.',
      notAllowed: 'Choose one of the available options.',
    },
    db: {
      duplicate: 'A record with that data already exists.',
      notFound: "We couldn't find what you're looking for.",
    },
    company: {
      lastOwner: 'The company must have at least one owner.',
      countryDisabled: 'That country is not enabled yet.',
      currencyDisabled: 'That currency is not enabled yet.',
      localeDisabled: 'That language is not enabled yet.',
    },
    money: {
      invalid: 'The amount is not valid.',
    },
  },
};
