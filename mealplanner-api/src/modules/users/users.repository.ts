import { Injectable } from '@nestjs/common';
import { Prisma, type User } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import type { SignUpDto, UpdateAccountDto } from '@mealplanner/shared';

export type UserEntity = Omit<User, 'passwordHash'>;

// Every read omits passwordHash,except findCredentialsByEmail and the *WithPassword methods.
// Services map these rows to the shared UserDto before they leave the API.
@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(userId: string): Promise<UserEntity | null> {
    return this.prisma.user.findUnique({
      where: { id: userId },
      omit: { passwordHash: true },
    });
  }

  findByEmail(email: string): Promise<UserEntity | null> {
    return this.prisma.user.findUnique({
      where: { email },
      omit: { passwordHash: true },
    });
  }

  /** Only what sign-in needs to check a password: the id and the hash, nothing else. */
  findCredentialsByEmail(
    email: string,
  ): Promise<{ id: string; passwordHash: string } | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true },
    });
  }

  findByIdWithPassword(userId: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id: userId } });
  }

  /**
   * Creates the user and its onboarding rows in one nested write, which Prisma
   * runs as a single transaction. The plain password is dropped; only passwordHash
   * is stored. Returns null when the email is already taken.
   */
  async createWithProfile(
    signUp: SignUpDto,
    passwordHash: string,
  ): Promise<UserEntity | null> {
    const { account, bodyMeasurements, plannerSettings } = signUp;
    const {
      nutritionTargets,
      eatingStyle,
      foodsToAvoid,
      weeklyBudget,
      isAutoGenerateEnabled,
    } = plannerSettings;

    const { password, ...accountFields } = account;
    try {
      return await this.prisma.user.create({
        data: {
          ...accountFields,
          passwordHash,
          bodyMeasurements: { create: bodyMeasurements },
          // The settings sections are stored as columns of one planner settings row.
          plannerSettings: {
            create: {
              ...nutritionTargets,
              ...eatingStyle,
              weeklyBudget,
              isAutoGenerateEnabled,
              avoidedAllergens: foodsToAvoid.allergens,
              avoidedCatalogFoods: {
                connect: foodsToAvoid.catalogFoodIds.map((id) => ({ id })),
              },
            },
          },
        },
        omit: { passwordHash: true },
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        return null;
      }
      throw error;
    }
  }

  update(userId: string, data: UpdateAccountDto): Promise<UserEntity> {
    return this.prisma.user.update({
      where: { id: userId },
      data,
      omit: { passwordHash: true },
    });
  }

  updateAvatarUrl(userId: string, avatarUrl: string): Promise<UserEntity> {
    return this.prisma.user.update({
      where: { id: userId },
      data: { avatarUrl },
      omit: { passwordHash: true },
    });
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
      select: { id: true },
    });
  }

  // Related rows cascade in the schema.
  async delete(userId: string): Promise<void> {
    await this.prisma.user.delete({
      where: { id: userId },
      select: { id: true },
    });
  }
}

// Email is the only unique column a new user can collide on.
function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}
