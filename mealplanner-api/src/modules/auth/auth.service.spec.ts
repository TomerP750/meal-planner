import { NotFoundException } from '@nestjs/common';
import {
  PasswordHasher,
  TokenService,
  type TokenPair,
} from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mocked,
} from 'vitest';
import { FoodsService } from '../foods/foods.service';
import { MealPlansService } from '../meal-plans/meal-plans.service';
import { UsersRepository, type UserEntity } from '../users/users.repository';
import { AuthService } from './auth.service';

const DEMO_USER_ID = '00000000-0000-4000-8000-000000000001';
const TOKENS: TokenPair = {
  accessToken: 'access-token',
  refreshToken: 'refresh-token',
  expiresIn: 900,
};

const demoUser: UserEntity = {
  id: DEMO_USER_ID,
  firstName: 'Demo',
  lastName: 'User',
  email: 'demo@example.com',
  avatarUrl: null,
  role: 'USER',
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T00:00:00.000Z'),
};

describe('AuthService', () => {
  let service: AuthService;
  let mockUsersRepository: Mocked<Pick<UsersRepository, 'findByEmail'>>;
  let mockMealPlansService: Mocked<
    Pick<MealPlansService, 'copyNewestPlanToEmptyWeek'>
  >;
  let mockTokenService: Mocked<Pick<TokenService, 'issue'>>;

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    // A Wednesday; its week starts on Sunday 2026-12-20.
    vi.setSystemTime(new Date('2026-12-23T10:00:00.000Z'));

    mockUsersRepository = {
      findByEmail: vi
        .fn<UsersRepository['findByEmail']>()
        .mockResolvedValue(demoUser),
    };
    mockMealPlansService = {
      copyNewestPlanToEmptyWeek: vi
        .fn<MealPlansService['copyNewestPlanToEmptyWeek']>()
        .mockResolvedValue(undefined),
    };
    mockTokenService = {
      issue: vi.fn<TokenService['issue']>().mockResolvedValue(TOKENS),
    };

    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersRepository, useValue: mockUsersRepository },
        { provide: MealPlansService, useValue: mockMealPlansService },
        { provide: TokenService, useValue: mockTokenService },
        { provide: FoodsService, useValue: {} },
        { provide: PasswordHasher, useValue: {} },
      ],
    }).compile();
    service = module.get(AuthService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('startDemo', () => {
    it('should start a session for the demo user when it exists', async () => {
      const session = await service.startDemo();

      expect(mockUsersRepository.findByEmail).toHaveBeenCalledWith(
        'demo@example.com',
      );
      expect(mockTokenService.issue).toHaveBeenCalledWith(
        DEMO_USER_ID,
        expect.anything(),
      );
      expect(session.tokens).toEqual(TOKENS);
      expect(session.user.id).toBe(DEMO_USER_ID);
    });

    it("should prepare a plan from this week's Sunday when the demo starts midweek", async () => {
      await service.startDemo();

      expect(
        mockMealPlansService.copyNewestPlanToEmptyWeek,
      ).toHaveBeenCalledWith(DEMO_USER_ID, '2026-12-20');
    });

    it('should throw NotFoundException and issue no tokens when the demo user was not seeded', async () => {
      mockUsersRepository.findByEmail.mockResolvedValue(null);

      await expect(service.startDemo()).rejects.toThrow(NotFoundException);
      expect(mockTokenService.issue).not.toHaveBeenCalled();
    });
  });
});
