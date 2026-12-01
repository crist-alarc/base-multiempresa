/**
 * Idioma base. Toda clave nueva se agrega primero aquí; los demás idiomas deben tener las mismas
 * claves (lo exige el tipo `Messages` y lo revisa el test). Formato ICU: {name}, {count, plural, ...}.
 * Los montos llegan ya formateados con `formatMoney` (no se formatean dentro del mensaje).
 */
export const esCL = {
  app: {
    name: 'Base Multiempresa',
    tagline: 'Una base para crear apps multiempresa en web, Android e iOS.',
  },
  common: {
    save: 'Guardar',
    cancel: 'Cancelar',
    loading: 'Cargando…',
    back: 'Volver',
  },
  auth: {
    signIn: 'Iniciar sesión',
    signOut: 'Cerrar sesión',
    email: 'Email',
    password: 'Contraseña',
    welcome: 'Hola, {name}',
  },
  companies: {
    title: 'Mis empresas',
    empty: 'Todavía no tienes empresas.',
    create: 'Crear empresa',
    name: 'Nombre de la empresa',
    country: 'País',
    count: '{count, plural, =0 {Sin empresas} one {1 empresa} other {# empresas}}',
    role: {
      owner: 'Dueño',
      admin: 'Administrador',
      member: 'Miembro',
      viewer: 'Solo lectura',
    },
  },
  settings: {
    language: 'Idioma',
    currency: 'Moneda',
    timezone: 'Zona horaria',
  },
  errors: {
    unexpected: 'Ocurrió un error inesperado. Intenta de nuevo.',
    auth: {
      required: 'Debes iniciar sesión.',
      forbidden: 'No tienes permiso para hacer esto.',
      invalidCredentials: 'Email o contraseña incorrectos.',
    },
    validation: {
      invalid: 'El valor no es válido.',
      tooShort: 'Es demasiado corto.',
      tooLong: 'Es demasiado largo.',
      notAllowed: 'Elige una de las opciones disponibles.',
    },
    db: {
      duplicate: 'Ya existe un registro con esos datos.',
      notFound: 'No se encontró lo que buscas.',
    },
    company: {
      lastOwner: 'La empresa debe tener al menos un dueño.',
      countryDisabled: 'Ese país todavía no está habilitado.',
      currencyDisabled: 'Esa moneda todavía no está habilitada.',
      localeDisabled: 'Ese idioma todavía no está habilitado.',
    },
    money: {
      invalid: 'El monto no es válido.',
    },
  },
} as const;
