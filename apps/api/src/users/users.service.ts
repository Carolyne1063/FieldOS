import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, asc, eq, isNull } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import type { UserRole } from '@fieldos/shared';
import { AuditService } from '../audit/audit.service.js';
import { DRIZZLE, type Database } from '../db/db.module.js';
import { refreshTokens, users } from '../db/schema.js';

// Never return password hashes.
const publicColumns = {
  id: users.id,
  name: users.name,
  email: users.email,
  role: users.role,
  isActive: users.isActive,
  mustChangePassword: users.mustChangePassword,
  createdAt: users.createdAt,
};

@Injectable()
export class UsersService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly audit: AuditService,
  ) {}

  list(organizationId: string) {
    return this.db
      .select(publicColumns)
      .from(users)
      .where(eq(users.organizationId, organizationId))
      .orderBy(asc(users.createdAt));
  }

  async create(
    organizationId: string,
    actorId: string,
    input: { name: string; email: string; role: UserRole; password: string },
  ) {
    const email = input.email.toLowerCase();

    const [existing] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const [created] = await this.db
      .insert(users)
      .values({
        organizationId,
        name: input.name,
        email,
        passwordHash,
        role: input.role,
        mustChangePassword: true,
      })
      .returning(publicColumns);
    if (!created) throw new Error('Could not create user');

    await this.audit.record({
      organizationId,
      actorUserId: actorId,
      action: 'user.created',
      entityType: 'user',
      entityId: created.id,
      metadata: { email: created.email, role: created.role },
    });

    return created;
  }

  async update(
    organizationId: string,
    actorId: string,
    targetId: string,
    patch: { name?: string; role?: UserRole; isActive?: boolean },
  ) {
    // The company filter is what keeps other companies' users invisible.
    const [target] = await this.db
      .select()
      .from(users)
      .where(
        and(eq(users.id, targetId), eq(users.organizationId, organizationId)),
      )
      .limit(1);
    if (!target) throw new NotFoundException('User not found');

    const changingOwnRole =
      patch.role !== undefined && patch.role !== target.role;
    const deactivatingSelf = patch.isActive === false;
    if (targetId === actorId && (changingOwnRole || deactivatingSelf)) {
      throw new BadRequestException(
        'You cannot change your own role or deactivate your own account',
      );
    }

    const [updated] = await this.db
      .update(users)
      .set(patch)
      .where(
        and(eq(users.id, targetId), eq(users.organizationId, organizationId)),
      )
      .returning(publicColumns);
    if (!updated) throw new NotFoundException('User not found');

    // A deactivated user is signed out everywhere.
    if (patch.isActive === false) {
      await this.db
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(refreshTokens.userId, targetId),
            isNull(refreshTokens.revokedAt),
          ),
        );
    }

    // Record only what actually changed, as before and after.
    const changes: Record<string, { from: unknown; to: unknown }> = {};
    for (const key of ['name', 'role', 'isActive'] as const) {
      const to = patch[key];
      if (to !== undefined && to !== target[key]) {
        changes[key] = { from: target[key], to };
      }
    }
    if (Object.keys(changes).length > 0) {
      const action = changes.isActive
        ? patch.isActive
          ? 'user.reactivated'
          : 'user.deactivated'
        : 'user.updated';
      await this.audit.record({
        organizationId,
        actorUserId: actorId,
        action,
        entityType: 'user',
        entityId: targetId,
        metadata: { changes },
      });
    }

    return updated;
  }
}