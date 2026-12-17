import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { AuthService } from './auth.service';
import { Auth } from '@/auth/entities/auth.entity';
import { User } from '@/user/entities/user.entity';
import { UserService } from '@/user/user.service';
import refreshConfig from '@/auth/config/refresh.config';
import { Role } from '@workspace/types';

describe('AuthService', () => {
  let service: AuthService;
  let userService: { findByEmail: jest.Mock };
  let dataSource: { transaction: jest.Mock };

  beforeEach(async () => {
    userService = {
      findByEmail: jest.fn(),
    };
    dataSource = {
      transaction: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getRepositoryToken(Auth),
          useValue: {
            findOne: jest.fn(),
            update: jest.fn(),
          },
        },
        {
          provide: UserService,
          useValue: userService,
        },
        {
          provide: DataSource,
          useValue: dataSource,
        },
        {
          provide: JwtService,
          useValue: {
            signAsync: jest.fn(),
          },
        },
        {
          provide: refreshConfig.KEY,
          useValue: {
            secret: 'test-refresh-secret',
            expiresIn: '7d',
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createUser', () => {
    it('should return only safe user fields without hashedPassword or refreshToken', async () => {
      userService.findByEmail.mockResolvedValue(null);

      const savedUser = {
        id: 1,
        userName: 'Alice',
        email: 'alice@example.com',
        role: Role.USER,
      };

      const transactionalEntityManager = {
        create: jest.fn((entity, dto) => dto),
        save: jest.fn((entity, record) => {
          if (entity === User) {
            return Promise.resolve(savedUser);
          }
          return Promise.resolve({
            id: 10,
            ...record,
            refreshToken: 'secret-refresh-token',
          });
        }),
      };

      dataSource.transaction.mockImplementation((cb) =>
        cb(transactionalEntityManager),
      );

      const result = await service.createUser({
        userName: 'Alice',
        email: 'alice@example.com',
        password: 'Password1!',
      });

      expect(result).toEqual({
        id: 1,
        name: 'Alice',
        email: 'alice@example.com',
        role: Role.USER,
      });
      expect(result).not.toHaveProperty('hashedPassword');
      expect(result).not.toHaveProperty('refreshToken');
    });
  });
});
