import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import type { UserDto } from '@mealplanner/shared';
import type { User } from '../../generated/prisma/client';
import { UsersRepository } from './users.repository';
import type { ChangePasswordDto } from './users.schemas';
import { UsersService } from './users.service';

const USER_ID = '00000000-0000-4000-8000-000000000001';
const STORED_PASSWORD_HASH = 'stored-hash';
const NEW_PASSWORD_HASH = 'new-hash';

const CREATED_AT_ISO = '2026-01-01T00:00:00.000Z';

const storedUser: Omit<User, 'passwordHash'> = {
  id: USER_ID,
  firstName: 'test',
  lastName: 'user',
  email: 'user@test.com',
  avatarUrl: null,
  role: 'USER',
  createdAt: new Date(CREATED_AT_ISO),
  updatedAt: new Date(CREATED_AT_ISO),
};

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
  let usersRepository: jest.Mocked<
    Pick<UsersRepository, 'findById' | 'findByIdWithPassword' | 'updatePassword' | 'delete'>
  >;
  let passwordHasher: jest.Mocked<Pick<PasswordHasher, 'verify' | 'hash'>>;
  let tokenService: jest.Mocked<Pick<TokenService, 'revokeAll'>>;

  beforeEach(async () => {
    usersRepository = {
      findById: jest.fn<UsersRepository['findById']>().mockResolvedValue(storedUser),
      findByIdWithPassword: jest
        .fn<UsersRepository['findByIdWithPassword']>()
        .mockResolvedValue({ id: USER_ID, passwordHash: STORED_PASSWORD_HASH } as User),
      updatePassword: jest.fn<UsersRepository['updatePassword']>().mockResolvedValue(undefined),
      delete: jest.fn<UsersRepository['delete']>().mockResolvedValue(undefined),
    };
    passwordHasher = {
      verify: jest.fn<PasswordHasher['verify']>().mockResolvedValue(true),
      hash: jest.fn<PasswordHasher['hash']>().mockResolvedValue(NEW_PASSWORD_HASH),
    };
    tokenService = { revokeAll: jest.fn<TokenService['revokeAll']>().mockResolvedValue(undefined) };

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
    it('returns the user with ISO date strings when the account exists', async () => {
      await expect(service.getById(USER_ID)).resolves.toEqual(expectedUserDto);
      expect(usersRepository.findById).toHaveBeenCalledWith(USER_ID);
    });

    it('rejects with not found when the account no longer exists', async () => {
      usersRepository.findById.mockResolvedValue(null);

      await expect(service.getById(USER_ID)).rejects.toThrow(NotFoundException);
    });
  });

  describe('changePassword', () => {
    it('rejects a new password that differs from its confirmation, before reading the user', async () => {
      const mismatched = { ...validChangePassword, confirmNewPassword: 'otherPassword1' };

      await expect(service.changePassword(USER_ID, mismatched)).rejects.toThrow(BadRequestException);
      expect(usersRepository.findByIdWithPassword).not.toHaveBeenCalled();
    });

    it('rejects a wrong current password and keeps the stored one', async () => {
      passwordHasher.verify.mockResolvedValue(false);

      await expect(service.changePassword(USER_ID, validChangePassword)).rejects.toThrow(BadRequestException);
      expect(usersRepository.updatePassword).not.toHaveBeenCalled();
      expect(tokenService.revokeAll).not.toHaveBeenCalled();
    });

    it('saves the new password hash and signs the user out everywhere', async () => {
      await service.changePassword(USER_ID, validChangePassword);

      expect(passwordHasher.verify).toHaveBeenCalledWith(validChangePassword.currentPassword, STORED_PASSWORD_HASH);
      expect(usersRepository.updatePassword).toHaveBeenCalledWith(USER_ID, NEW_PASSWORD_HASH);
      expect(tokenService.revokeAll).toHaveBeenCalledWith(USER_ID);
    });
  });

  describe('deleteAccount', () => {
    it('revokes every session before deleting the account', async () => {
      await service.deleteAccount(USER_ID);

      const revokeOrder = tokenService.revokeAll.mock.invocationCallOrder[0];
      const deleteOrder = usersRepository.delete.mock.invocationCallOrder[0];
      expect(revokeOrder).toBeLessThan(deleteOrder);
    });
  });
});
