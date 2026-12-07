import { Controller, Get, Query } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { requireOrgId } from '../auth/tenant.js';
import { parseBody } from '../common/validate.js';
import { AuditService } from './audit.service.js';

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  before: z.coerce.date().optional(),
});

@Controller('audit-logs')
@Roles('org_admin')
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  async list(@CurrentUser() current: AuthUser, @Query() query: unknown) {
    const options = parseBody(querySchema, query);
    return { entries: await this.audit.list(requireOrgId(current), options) };
  }
}