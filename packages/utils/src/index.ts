import { PERMISSION_DEFINITIONS } from '@acme/types';
import type { KnownPermissionCode, PermissionCode } from '@acme/types';

export const PERMISSIONS: KnownPermissionCode[] = PERMISSION_DEFINITIONS.map(
  (permission) => permission.code,
);

const PERMISSION_LABELS = Object.fromEntries(
  PERMISSION_DEFINITIONS.map((permission) => [permission.code, permission.description]),
) as Record<string, string>;

export const APP_NAME = 'nucon';

export function hasPermission(
  permissions: PermissionCode[] | undefined,
  permission: PermissionCode,
): boolean {
  return permissions?.includes(permission) ?? false;
}

export function getPermissionLabel(permission: PermissionCode): string {
  return PERMISSION_LABELS[permission] ?? permission;
}

export function formatDateTime(value: string | null): string {
  if (!value) {
    return '-';
  }

  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((chunk) => chunk[0]?.toUpperCase() ?? '')
    .join('');
}
