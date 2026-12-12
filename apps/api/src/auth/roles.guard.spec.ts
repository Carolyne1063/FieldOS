import 'reflect-metadata';
import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import type { AuthUser } from './auth.types.js';
import { ROLES_KEY } from './decorators.js';
import { RolesGuard } from './roles.guard.js';

const technician: AuthUser = {
  id: 'user-1',
  organizationId: 'org-1',
  role: 'technician',
  mustChangePassword: false,
};

// Builds a fake request context, optionally with a @Roles(...) label on it.
function contextFor(user: AuthUser | undefined, roles?: string[]) {
  const handler = () => undefined;
  if (roles) Reflect.defineMetadata(ROLES_KEY, roles, handler);
  class Controller {}
  return {
    getHandler: () => handler,
    getClass: () => Controller,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());

  it('allows any logged-in user when no roles are required', () => {
    expect(guard.canActivate(contextFor(technician))).toBe(true);
  });

  it('allows a user whose role is listed', () => {
    const ctx = contextFor(technician, ['technician', 'dispatcher']);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('refuses a user whose role is not listed', () => {
    const ctx = contextFor(technician, ['org_admin']);
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('refuses when there is no user at all', () => {
    const ctx = contextFor(undefined, ['org_admin']);
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});