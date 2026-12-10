import { Injectable } from '@nestjs/common';
import type { User } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { UpdateUserData } from './dto/user-data.dto';
import type { UserDto } from './dto/user.types';

// Every read omits passwordHash, except the *WithPassword methods.
@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(userId: string): Promise<UserDto | null> {
    return this.prisma.user.findUnique({ where: { id: userId }, omit: { passwordHash: true } });
  }

  findByEmail(email: string): Promise<UserDto | null> {
    return this.prisma.user.findUnique({ where: { email }, omit: { passwordHash: true } });
  }

  findByEmailWithPassword(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findByIdWithPassword(userId: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id: userId } });
  }

  update(userId: string, data: UpdateUserData): Promise<UserDto> {
    return this.prisma.user.update({ where: { id: userId }, data, omit: { passwordHash: true } });
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash }, select: { id: true } });
  }

  // Related rows cascade in the schema.
  async delete(userId: string): Promise<void> {
    await this.prisma.user.delete({ where: { id: userId }, select: { id: true } });
  }
}
