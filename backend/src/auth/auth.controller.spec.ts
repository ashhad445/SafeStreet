import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Request } from 'express';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;

  const mockAuthService = {
    register: jest.fn(),
    login: jest.fn(),
    refresh: jest.fn(),
    logout: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('register', () => {
    it('should register a new user and return tokens', async () => {
      const dto: RegisterDto = { email: 'test@test.com', password: 'password', name: 'Test User' };
      const result = { accessToken: 'access', refreshToken: 'refresh', user: { id: '1', email: dto.email, role: 'CITIZEN' } as any };
      
      mockAuthService.register.mockResolvedValue(result);

      expect(await controller.register(dto)).toEqual(result);
      expect(mockAuthService.register).toHaveBeenCalledWith(dto);
    });
  });

  describe('login', () => {
    it('should login and return tokens', async () => {
      const dto: LoginDto = { email: 'test@test.com', password: 'password' };
      const result = { accessToken: 'access', refreshToken: 'refresh', user: { id: '1', email: dto.email, role: 'CITIZEN' } as any };
      
      mockAuthService.login.mockResolvedValue(result);

      expect(await controller.login(dto)).toEqual(result);
      expect(mockAuthService.login).toHaveBeenCalledWith(dto);
    });
  });

  describe('refresh', () => {
    it('should refresh tokens', async () => {
      const req = { user: { id: '1', refreshToken: 'refresh' } } as unknown as Request;
      const result = { accessToken: 'new-access', refreshToken: 'new-refresh', user: { id: '1' } as any };

      mockAuthService.refresh.mockResolvedValue(result);

      expect(await controller.refresh(req)).toEqual(result);
      expect(mockAuthService.refresh).toHaveBeenCalledWith('1', 'refresh');
    });
  });

  describe('logout', () => {
    it('should logout user', async () => {
      const req = { user: { id: '1' } } as unknown as Request;
      mockAuthService.logout.mockResolvedValue(undefined);

      await controller.logout(req);
      expect(mockAuthService.logout).toHaveBeenCalledWith('1');
    });
  });
});
