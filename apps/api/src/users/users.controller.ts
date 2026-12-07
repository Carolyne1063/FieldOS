import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { requireOrgId } from '../auth/tenant.js';
import { parseBody } from '../common/validate.js';
import { UsersService } from './users.service.js';

const STAFF_ROLES = [
  'org_admin',
  'dispatcher',
  'supervisor',
  'technician',
] as const;

const createSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().email(),
  role: z.enum(STAFF_ROLES),
  password: z.string().min(8).max(72),
});

const updateSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    role: z.enum(STAFF_ROLES).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' });

@Controller('users')
@Roles('org_admin')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  async list(@CurrentUser() current: AuthUser) {
    return { users: await this.users.list(requireOrgId(current)) };
  }

  @Post()
  @HttpCode(201)
  async create(@CurrentUser() current: AuthUser, @Body() body: unknown) {
    const input = parseBody(createSchema, body);
    return {
      user: await this.users.create(requireOrgId(current), current.id, input),
    };
  }

  @Patch(':id')
  async update(
    @CurrentUser() current: AuthUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    if (!z.string().uuid().safeParse(id).success) {
      throw new BadRequestException('Invalid user id');
    }
    const patch = parseBody(updateSchema, body);
    return {
      user: await this.users.update(
        requireOrgId(current),
        current.id,
        id,
        patch,
      ),
    };
  }
}