/**
 * Roles dentro de una empresa y permisos (directrices, sección 5).
 * Los permisos se validan aquí (mensaje claro en servidor) y en la base con RLS (garantía final).
 * Cada app agrega sus acciones a `ACTIONS` y a la matriz, y replica la regla en sus políticas RLS.
 */
export const COMPANY_ROLES = ['owner', 'admin', 'member', 'viewer'] as const;
export type CompanyRole = (typeof COMPANY_ROLES)[number];

export const ACTIONS = [
  'company.read',
  'company.update',
  'company.billing',
  'members.read',
  'members.manage',
  'branches.manage',
] as const;
export type Action = (typeof ACTIONS)[number];

const MATRIX: Record<CompanyRole, readonly Action[]> = {
  owner: ACTIONS,
  admin: ['company.read', 'company.update', 'members.read', 'members.manage', 'branches.manage'],
  member: ['company.read', 'members.read'],
  viewer: ['company.read'],
};

export function can(role: CompanyRole | null | undefined, action: Action): boolean {
  return role ? MATRIX[role].includes(action) : false;
}

/** Un admin no puede asignar ni quitar el rol de dueño; solo un dueño puede. */
export function canAssignRole(actor: CompanyRole, target: CompanyRole): boolean {
  if (!can(actor, 'members.manage')) return false;
  return target !== 'owner' || actor === 'owner';
}
