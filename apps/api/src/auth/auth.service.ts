import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { CreateAuthDto } from './dto/create-auth.dto';
import { UpdateAuthDto } from './dto/update-auth.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Auth } from '@/auth/entities/auth.entity';
import { DataSource, Repository } from 'typeorm';
import { UserService } from '@/user/user.service';
import { hash, verify } from 'argon2';
import { User } from '@/user/entities/user.entity';
import { AuthenticatedUser, Role } from '@workspace/types';
import { AuthJwtPayload } from '@/auth/types/auth-jwt-payload';
import { JwtService } from '@nestjs/jwt';
import { ConfigType } from '@nestjs/config';
import refreshConfig from '@/auth/config/refresh.config';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Auth)
    private authRepository: Repository<Auth>,
    private readonly userService: UserService,
    private readonly dataSource: DataSource,
    private readonly jwtService: JwtService,
    @Inject(refreshConfig.KEY)
    private readonly refreshTokenConfig: ConfigType<typeof refreshConfig>,
  ) {}

  async createUser(createAuthDto: CreateAuthDto): Promise<AuthenticatedUser> {
    const user = await this.userService.findByEmail(createAuthDto.email);
    if (user) {
      throw new ConflictException('User already exists');
    }

    const hashedPassword = await hash(createAuthDto.password);

    return this.dataSource.transaction(async (transactionalEntityManager) => {
      const newUser = transactionalEntityManager.create(User, {
        userName: createAuthDto.userName,
        email: createAuthDto.email,
      });
      const savedUser = await transactionalEntityManager.save(User, newUser);
      const newAuth = transactionalEntityManager.create(Auth, {
        hashedPassword,
        authProvider: 'local',
        user: savedUser,
      });

      await transactionalEntityManager.save(Auth, newAuth);

      return {
        id: savedUser.id,
        name: savedUser.userName,
        email: savedUser.email,
        role: savedUser.role,
      };
    });
  }

  async validateLocalUser(
    email: string,
    password: string,
  ): Promise<AuthenticatedUser> {
    const authRecord = await this.authRepository.findOne({
      where: {
        authProvider: 'local',
        user: {
          email,
        },
      },
      relations: ['user'],
    });

    if (!authRecord || !authRecord.hashedPassword) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const isPasswordMatched = await verify(authRecord.hashedPassword, password);
    if (!isPasswordMatched) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const { user } = authRecord;
    return {
      id: user.id,
      name: user.userName,
      email: user.email,
      role: user.role,
    };
  }

  async signIn(userId: number, name: string, email: string, role: Role) {
    const { accessToken, refreshToken } = await this.generateTokens(
      userId,
      name,
      email,
      role,
    );
    const hashedRefreshToken = await hash(refreshToken);
    const result = await this.authRepository.update(
      {
        authProvider: 'local',
        user: userId as any,
      },
      {
        refreshToken: hashedRefreshToken,
      },
    );

    if (result.affected === 0) {
      throw new NotFoundException('User not found');
    }

    return {
      id: userId,
      name,
      email,
      role,
      accessToken,
      refreshToken,
    };
  }

  async signOut(userId: number) {
    return this.authRepository.update(
      { user: userId as any, authProvider: 'local' },
      { refreshToken: null },
    );
  }

  async generateTokens(
    userId: number,
    name: string,
    email: string,
    role: Role,
  ) {
    const payload: AuthJwtPayload = { sub: userId, name, email, role };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload),
      this.jwtService.signAsync(payload, this.refreshTokenConfig),
    ]);

    return {
      accessToken,
      refreshToken,
    };
  }

  async refreshToken(userId: number, name: string, email: string, role: Role) {
    const { accessToken, refreshToken } = await this.generateTokens(
      userId,
      name,
      email,
      role,
    );
    const hashedRefreshToken = await hash(refreshToken);
    const result = await this.authRepository.update(
      {
        authProvider: 'local',
        user: userId as any,
      },
      {
        refreshToken: hashedRefreshToken,
      },
    );

    if (result.affected === 0) {
      throw new NotFoundException('User not found');
    }
    return {
      id: userId,
      name,
      email,
      role,
      accessToken,
      refreshToken,
    };
  }

  async validateJwtUser(payload: AuthJwtPayload): Promise<AuthenticatedUser> {
    const currentUser: AuthenticatedUser = {
      id: payload.sub,
      name: payload.name,
      email: payload.email,
      role: payload.role as Role,
    };

    return currentUser;
  }

  async validateRefreshToken(
    userId: number,
    refreshToken: string,
  ): Promise<AuthenticatedUser> {
    const authRecord = await this.authRepository.findOne({
      where: {
        authProvider: 'local',
        user: {
          id: userId,
        },
      },
      relations: ['user'],
    });
    if (!authRecord || !authRecord.refreshToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const isRefreshTokenMatched = await verify(
      authRecord.refreshToken,
      refreshToken,
    );

    if (!isRefreshTokenMatched) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    const { user } = authRecord;
    return {
      id: user.id,
      name: user.userName,
      email: user.email,
      role: user.role,
    };
  }

  update(id: number, updateAuthDto: UpdateAuthDto) {
    return `This action updates a #${id} auth`;
  }

  remove(id: number) {
    return `This action removes a #${id} auth`;
  }
}
