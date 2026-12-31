import { beforeEach, describe, expect, it, vi, type Mocked } from 'vitest';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { getDiskToken, type StorageDisk } from '@nestjs/storage';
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

const AVATAR_PUBLIC_URL = `https://storage.test/avatars/${USER_ID}`;
const AVATAR_CONTENT_TYPE = 'image/png';
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const avatarImage = Buffer.from(PNG_SIGNATURE);

describe('UsersService', () => {
  let service: UsersService;
  let mockAvatarsDisk: Mocked<Pick<StorageDisk, 'put' | 'url' | 'delete'>>;
  let usersRepository: Mocked<
    Pick<
      UsersRepository,
      | 'findById'
      | 'findByIdWithPassword'
      | 'update'
      | 'updateAvatarUrl'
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
      updateAvatarUrl: vi
        .fn<UsersRepository['updateAvatarUrl']>()
        .mockResolvedValue(storedUser),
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
    mockAvatarsDisk = {
      put: vi.fn<StorageDisk['put']>().mockResolvedValue({
        key: USER_ID,
        size: avatarImage.length,
        contentType: AVATAR_CONTENT_TYPE,
      }),
      url: vi.fn<StorageDisk['url']>().mockReturnValue(AVATAR_PUBLIC_URL),
      delete: vi.fn<StorageDisk['delete']>().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: UsersRepository, useValue: usersRepository },
        { provide: PasswordHasher, useValue: passwordHasher },
        { provide: TokenService, useValue: tokenService },
        { provide: getDiskToken('avatars'), useValue: mockAvatarsDisk },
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

  describe('uploadAvatar', () => {
    const uploadAvatar = () => service.uploadAvatar(USER_ID, avatarImage);

    it.each([
      { fileKind: 'not an image', file: Buffer.from('plain text') },
      { fileKind: 'a GIF', file: Buffer.from('GIF89a') },
    ])(
      'should throw BadRequestException and store nothing when the file is $fileKind',
      async ({ file }) => {
        await expect(service.uploadAvatar(USER_ID, file)).rejects.toThrow(
          BadRequestException,
        );
        expect(mockAvatarsDisk.put).not.toHaveBeenCalled();
      },
    );

    it('should store the image under the user id with its real type when the upload succeeds', async () => {
      await uploadAvatar();

      expect(mockAvatarsDisk.put).toHaveBeenCalledWith(USER_ID, avatarImage, {
        contentType: AVATAR_CONTENT_TYPE,
      });
    });

    it('should save a versioned public link and return the updated user when the upload succeeds', async () => {
      const savedAvatarUrl = `${AVATAR_PUBLIC_URL}?v=1`;
      usersRepository.updateAvatarUrl.mockResolvedValue({
        ...storedUser,
        avatarUrl: savedAvatarUrl,
      });

      const updatedUser = await uploadAvatar();

      const [updatedUserId, avatarUrl] =
        usersRepository.updateAvatarUrl.mock.calls[0];
      expect(updatedUserId).toBe(USER_ID);
      expect(avatarUrl).toMatch(/\?v=\d+$/);
      expect(avatarUrl.startsWith(AVATAR_PUBLIC_URL)).toBe(true);
      expect(updatedUser).toEqual({
        ...expectedUserDto,
        avatarUrl: savedAvatarUrl,
      });
    });

    it('should throw ForbiddenException and store nothing when the user is the demo user', async () => {
      usersRepository.findById.mockResolvedValue(demoUser);

      await expect(uploadAvatar()).rejects.toThrow(ForbiddenException);
      expect(mockAvatarsDisk.put).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException and store nothing when the account no longer exists', async () => {
      usersRepository.findById.mockResolvedValue(null);

      await expect(uploadAvatar()).rejects.toThrow(NotFoundException);
      expect(mockAvatarsDisk.put).not.toHaveBeenCalled();
    });

    it('should keep the saved link when storing the image fails', async () => {
      const storageError = new Error('Storage is down');
      mockAvatarsDisk.put.mockRejectedValue(storageError);

      await expect(uploadAvatar()).rejects.toThrow(storageError);
      expect(usersRepository.updateAvatarUrl).not.toHaveBeenCalled();
    });
  });

  describe('deleteAccount', () => {
    it('should throw ForbiddenException, delete nothing and keep every session when the user is the demo user', async () => {
      usersRepository.findById.mockResolvedValue(demoUser);

      await expect(service.deleteAccount(USER_ID)).rejects.toThrow(
        ForbiddenException,
      );
      expect(mockAvatarsDisk.delete).not.toHaveBeenCalled();
      expect(usersRepository.delete).not.toHaveBeenCalled();
      expect(tokenService.revokeAll).not.toHaveBeenCalled();
    });

    it('should delete the photo and the account when the user is not the demo user', async () => {
      await service.deleteAccount(USER_ID);

      expect(mockAvatarsDisk.delete).toHaveBeenCalledWith(USER_ID);
      expect(usersRepository.delete).toHaveBeenCalledWith(USER_ID);
    });

    it('should keep the account and every session when deleting the photo fails', async () => {
      const storageError = new Error('Storage is down');
      mockAvatarsDisk.delete.mockRejectedValue(storageError);

      await expect(service.deleteAccount(USER_ID)).rejects.toThrow(
        storageError,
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
