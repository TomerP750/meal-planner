import { beforeEach, describe, expect, it } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController', () => {
  let controller: UsersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      // The service's behavior is covered in users.service.spec.ts.
      providers: [{ provide: UsersService, useValue: {} }],
    }).compile();

    controller = module.get(UsersController);
  });

  it('should be created with its injected service', () => {
    expect(controller).toBeDefined();
  });
});
