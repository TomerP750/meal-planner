import { beforeEach, describe, expect, it, vi, type Mocked } from 'vitest';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import type { UserDto } from '@mealplanner/shared';
import type { User } from '../../generated/prisma/client';
import { UsersRepository, type UserEntity } from './users.repository';
import type { ChangePasswordDto } from './users.schemas';
import { UsersService } from './users.service';

const USER_ID = '00000000-0000-4000-8000-000000000001';
const STORED_PASSWORD_HASH = 'stored-hash';
const NEW_PASSWORD_HASH = 'new-hash';

const CREATED_AT_ISO = '2026-01-01T00:00:00.000Z';

const storedUser: UserEntity = {
  id: USER_ID,
  firstName: 'test',
  lastName: 'user',
  email: 'user@test.com',
  avatarUrl: null,
  role: 'USER',
  createdAt: new Date(CREATED_AT_ISO),
  updatedAt: new Date(CREATED_AT_ISO),
};

const demoUser: UserEntity = { ...storedUser, email: 'demo@example.com' };

const expectedUserDto: UserDto = {
  ...storedUser,
  createdAt: CREATED_AT_ISO,
  updatedAt: CREATED_AT_ISO,
};

const validChangePassword: ChangePasswordDto = {
  currentPassword: 'oldPassword1',
  newPassword: 'newPassword1',
  confirmNewPassword: 'newPassword1',
};

describe('UsersService', () => {
  let service: UsersService;
  let usersRepository: Mocked<
    Pick<
      UsersRepository,
      | 'findById'
      | 'findByIdWithPassword'
      | 'update'
      | 'updatePassword'
      | 'delete'
    >
  >;
  let passwordHasher: Mocked<Pick<PasswordHasher, 'verify' | 'hash'>>;
  let tokenService: Mocked<Pick<TokenService, 'revokeAll'>>;

  beforeEach(async () => {
    usersRepository = {
      findById: vi
        .fn<UsersRepository['findById']>()
        .mockResolvedValue(storedUser),
      findByIdWithPassword: vi
        .fn<UsersRepository['findByIdWithPassword']>()
        .mockResolvedValue({
          id: USER_ID,
          passwordHash: STORED_PASSWORD_HASH,
        } as User),
      update: vi.fn<UsersRepository['update']>().mockResolvedValue(storedUser),
      updatePassword: vi
        .fn<UsersRepository['updatePassword']>()
        .mockResolvedValue(undefined),
      delete: vi.fn<UsersRepository['delete']>().mockResolvedValue(undefined),
    };
    passwordHasher = {
      verify: vi.fn<PasswordHasher['verify']>().mockResolvedValue(true),
      hash: vi
        .fn<PasswordHasher['hash']>()
        .mockResolvedValue(NEW_PASSWORD_HASH),
    };
    tokenService = {
      revokeAll: vi
        .fn<TokenService['revokeAll']>()
        .mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: UsersRepository, useValue: usersRepository },
        { provide: PasswordHasher, useValue: passwordHasher },
        { provide: TokenService, useValue: tokenService },
      ],
    }).compile();

    service = module.get(UsersService);
  });

  describe('getById', () => {
    it('should return the user with ISO date strings when the account exists', async () => {
      await expect(service.getById(USER_ID)).resolves.toEqual(expectedUserDto);
      expect(usersRepository.findById).toHaveBeenCalledWith(USER_ID);
    });

    it('should throw NotFoundException when the account no longer exists', async () => {
      usersRepository.findById.mockResolvedValue(null);

      await expect(service.getById(USER_ID)).rejects.toThrow(NotFoundException);
    });
  });

  describe('changePassword', () => {
    it('should throw BadRequestException before reading the user when the new password differs from its confirmation', async () => {
      const mismatched = {
        ...validChangePassword,
        confirmNewPassword: 'otherPassword1',
      };

      await expect(service.changePassword(USER_ID, mismatched)).rejects.toThrow(
        BadRequestException,
      );
      expect(usersRepository.findByIdWithPassword).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException and keep the stored password when the current password is wrong', async () => {
      passwordHasher.verify.mockResolvedValue(false);

      await expect(
        service.changePassword(USER_ID, validChangePassword),
      ).rejects.toThrow(BadRequestException);
      expect(usersRepository.updatePassword).not.toHaveBeenCalled();
      expect(tokenService.revokeAll).not.toHaveBeenCalled();
    });

    it('should save the new password hash and sign the user out everywhere when the current password is right', async () => {
      await service.changePassword(USER_ID, validChangePassword);

      expect(passwordHasher.verify).toHaveBeenCalledWith(
        validChangePassword.currentPassword,
        STORED_PASSWORD_HASH,
      );
      expect(usersRepository.updatePassword).toHaveBeenCalledWith(
        USER_ID,
        NEW_PASSWORD_HASH,
      );
      expect(tokenService.revokeAll).toHaveBeenCalledWith(USER_ID);
    });
  });

  describe('updateAccount', () => {
    const accountChanges = {
      firstName: 'New',
      lastName: 'Name',
      email: 'new@test.com',
      avatarUrl: null,
    };

    it('should save the changes when the user is not the demo user', async () => {
      await service.updateAccount(USER_ID, accountChanges);

      expect(usersRepository.update).toHaveBeenCalledWith(
        USER_ID,
        accountChanges,
      );
    });

    it('should throw ForbiddenException and save nothing when the user is the demo user', async () => {
      usersRepository.findById.mockResolvedValue(demoUser);

      await expect(
        service.updateAccount(USER_ID, accountChanges),
      ).rejects.toThrow(ForbiddenException);
      expect(usersRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('deleteAccount', () => {
    it('should throw ForbiddenException, delete nothing and keep every session when the user is the demo user', async () => {
      usersRepository.findById.mockResolvedValue(demoUser);

      await expect(service.deleteAccount(USER_ID)).rejects.toThrow(
        ForbiddenException,
      );
      expect(usersRepository.delete).not.toHaveBeenCalled();
      expect(tokenService.revokeAll).not.toHaveBeenCalled();
    });

    it('should revoke every session before deleting the account', async () => {
      await service.deleteAccount(USER_ID);

      const revokeOrder = tokenService.revokeAll.mock.invocationCallOrder[0];
      const deleteOrder = usersRepository.delete.mock.invocationCallOrder[0];
      expect(revokeOrder).toBeLessThan(deleteOrder);
    });
  });
});
