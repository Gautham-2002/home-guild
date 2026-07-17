import { Test, type TestingModule } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { UnauthorizedException, HttpException } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { User } from "./entities/user.entity";
import { SmsService } from "./sms/sms.service";
import { REDIS_CLIENT } from "../../common/redis/redis.constants";
import { UserRole, Language } from "@kaamwala/shared-types";
import type { Repository } from "typeorm";

// ============================================================
// Mocks
// ============================================================

const mockRedis = {
  incr: jest.fn(),
  expire: jest.fn(),
  setex: jest.fn(),
  get: jest.fn(),
  del: jest.fn(),
};

const mockUserRepo: Partial<Repository<User>> = {
  findOne: jest.fn(),
  save: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
};

const mockJwtService = {
  sign: jest.fn(),
  verify: jest.fn(),
};

const mockSmsService = {
  sendOtp: jest.fn(),
};

const mockConfigService = {
  get: jest.fn((key: string, defaultValue?: string) => {
    const values: Record<string, string> = {
      JWT_SECRET: "test-secret",
      JWT_REFRESH_SECRET: "test-refresh-secret",
      NODE_ENV: "test",
    };
    return values[key] ?? defaultValue;
  }),
};

const mockLogger = {
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  debug: jest.fn(),
};

// ============================================================
// Helpers
// ============================================================

const makeUser = (overrides: Partial<User> = {}): User =>
  Object.assign(new User(), {
    id: "user-uuid-1",
    phone: "+919876543210",
    role: UserRole.CUSTOMER,
    name: null,
    fcm_token: null,
    language: Language.EN,
    is_active: true,
    last_login_at: null,
    created_at: new Date(),
    updated_at: new Date(),
    deleted_at: null,
    ...overrides,
  });

const makeOtpRecord = (
  overrides: { otp?: string; attempts?: number } = {},
): string =>
  JSON.stringify({
    otp: overrides.otp ?? "123456",
    attempts: overrides.attempts ?? 0,
    created_at: Date.now(),
  });

// ============================================================
// Tests
// ============================================================

describe("AuthService", () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: mockUserRepo },
        { provide: REDIS_CLIENT, useValue: mockRedis },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: SmsService, useValue: mockSmsService },
        {
          provide: `PinoLogger:${AuthService.name}`,
          useValue: mockLogger,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  // ----------------------------------------------------------
  // sendOtp
  // ----------------------------------------------------------

  describe("sendOtp", () => {
    beforeEach(() => {
      mockRedis.incr.mockResolvedValue(1);
      mockRedis.expire.mockResolvedValue(1);
      mockRedis.setex.mockResolvedValue("OK");
      mockSmsService.sendOtp.mockResolvedValue(undefined);
    });

    it("should store OTP in Redis with 10-minute TTL", async () => {
      await service.sendOtp("+919876543210");

      expect(mockRedis.setex).toHaveBeenCalledWith(
        "otp:+919876543210",
        600,
        expect.stringContaining('"attempts":0'),
      );
    });

    it("should throw TooManyRequests after 3 sends in one hour", async () => {
      mockRedis.incr.mockResolvedValue(4);

      await expect(service.sendOtp("+919876543210")).rejects.toBeInstanceOf(
        HttpException,
      );
    });

    it("should normalise 10-digit phone to +91 prefix", async () => {
      await service.sendOtp("9876543210");

      expect(mockSmsService.sendOtp).toHaveBeenCalledWith(
        "+919876543210",
        expect.any(String),
      );
    });

    it("should call SMS service with normalised phone and 6-digit OTP", async () => {
      await service.sendOtp("+919876543210");

      expect(mockSmsService.sendOtp).toHaveBeenCalledWith(
        "+919876543210",
        expect.stringMatching(/^\d{6}$/),
      );
    });

    it("should set a rate-limit key in Redis", async () => {
      await service.sendOtp("+919876543210");

      expect(mockRedis.incr).toHaveBeenCalledWith(
        expect.stringContaining("otp:rate:+919876543210:"),
      );
      expect(mockRedis.expire).toHaveBeenCalledWith(expect.any(String), 3600);
    });
  });

  // ----------------------------------------------------------
  // verifyOtp
  // ----------------------------------------------------------

  describe("verifyOtp", () => {
    it("should return tokens on correct OTP", async () => {
      mockRedis.get.mockResolvedValue(makeOtpRecord({ otp: "123456" }));
      mockRedis.setex.mockResolvedValue("OK");
      mockRedis.del.mockResolvedValue(1);

      const user = makeUser();
      jest
        .spyOn(mockUserRepo, "findOne" as keyof typeof mockUserRepo)
        .mockResolvedValue(user);
      (mockUserRepo.update as jest.Mock).mockResolvedValue({ affected: 1 });
      mockJwtService.sign.mockReturnValue("mock_jwt_token");

      const result = await service.verifyOtp(
        "+919876543210",
        "123456",
        "device-abc",
      );

      expect(result.access_token).toBe("mock_jwt_token");
      expect(result.refresh_token).toBe("mock_jwt_token");
      expect(result.user.phone).toBe("+919876543210");
    });

    it("should throw UnauthorizedException when OTP not in Redis (expired)", async () => {
      mockRedis.get.mockResolvedValue(null);

      await expect(
        service.verifyOtp("+919876543210", "123456", "device-abc"),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it("should throw after 5 incorrect attempts and delete the OTP key", async () => {
      mockRedis.get.mockResolvedValue(
        makeOtpRecord({ otp: "123456", attempts: 5 }),
      );
      mockRedis.setex.mockResolvedValue("OK");
      mockRedis.del.mockResolvedValue(1);

      await expect(
        service.verifyOtp("+919876543210", "wrong", "device-abc"),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(mockRedis.del).toHaveBeenCalledWith("otp:+919876543210");
    });

    it("should throw UnauthorizedException on wrong OTP", async () => {
      mockRedis.get.mockResolvedValue(
        makeOtpRecord({ otp: "123456", attempts: 0 }),
      );
      mockRedis.setex.mockResolvedValue("OK");

      await expect(
        service.verifyOtp("+919876543210", "999999", "device-abc"),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it("should delete OTP from Redis after successful verification", async () => {
      mockRedis.get.mockResolvedValue(makeOtpRecord({ otp: "123456" }));
      mockRedis.setex.mockResolvedValue("OK");
      mockRedis.del.mockResolvedValue(1);

      const user = makeUser();
      jest
        .spyOn(mockUserRepo, "findOne" as keyof typeof mockUserRepo)
        .mockResolvedValue(user);
      (mockUserRepo.update as jest.Mock).mockResolvedValue({ affected: 1 });
      mockJwtService.sign.mockReturnValue("mock_jwt_token");

      await service.verifyOtp("+919876543210", "123456", "device-abc");

      expect(mockRedis.del).toHaveBeenCalledWith("otp:+919876543210");
    });

    it("should create a new user when phone is not registered", async () => {
      mockRedis.get.mockResolvedValue(makeOtpRecord({ otp: "123456" }));
      mockRedis.setex.mockResolvedValue("OK");
      mockRedis.del.mockResolvedValue(1);

      jest
        .spyOn(mockUserRepo, "findOne" as keyof typeof mockUserRepo)
        .mockResolvedValue(null);
      const newUser = makeUser({ id: "new-user-uuid" });
      (mockUserRepo.create as jest.Mock).mockReturnValue(newUser);
      (mockUserRepo.save as jest.Mock).mockResolvedValue(newUser);
      (mockUserRepo.update as jest.Mock).mockResolvedValue({ affected: 1 });
      mockJwtService.sign.mockReturnValue("mock_jwt_token");

      await service.verifyOtp("+919876543210", "123456", "device-abc");

      expect(mockUserRepo.save).toHaveBeenCalled();
    });

    it("should update FCM token when provided", async () => {
      mockRedis.get.mockResolvedValue(makeOtpRecord({ otp: "123456" }));
      mockRedis.setex.mockResolvedValue("OK");
      mockRedis.del.mockResolvedValue(1);

      const user = makeUser();
      jest
        .spyOn(mockUserRepo, "findOne" as keyof typeof mockUserRepo)
        .mockResolvedValue(user);
      (mockUserRepo.update as jest.Mock).mockResolvedValue({ affected: 1 });
      mockJwtService.sign.mockReturnValue("mock_jwt_token");

      await service.verifyOtp(
        "+919876543210",
        "123456",
        "device-abc",
        "fcm_token_xyz",
      );

      expect(mockUserRepo.update).toHaveBeenCalledWith(
        user.id,
        expect.objectContaining({ fcm_token: "fcm_token_xyz" }),
      );
    });
  });

  // ----------------------------------------------------------
  // refresh
  // ----------------------------------------------------------

  describe("refresh", () => {
    it("should issue new access token from valid refresh token", async () => {
      const user = makeUser();
      mockJwtService.verify.mockReturnValue({
        sub: user.id,
        role: user.role,
        phone: user.phone,
        jti: "token-id-1",
      });

      const storedRecord = JSON.stringify({
        token: "some-hash",
        device_id: "device-1",
      });
      mockRedis.get.mockResolvedValue(storedRecord);

      // The hash stored is SHA-256('mock_refresh_token')
      const crypto = await import("crypto");
      const realHash = crypto
        .createHash("sha256")
        .update("mock_refresh_token")
        .digest("hex");
      mockRedis.get.mockResolvedValue(
        JSON.stringify({ token: realHash, device_id: "device-1" }),
      );

      jest
        .spyOn(mockUserRepo, "findOne" as keyof typeof mockUserRepo)
        .mockResolvedValue(user);
      mockJwtService.sign.mockReturnValue("new_access_token");

      const result = await service.refresh("mock_refresh_token");

      expect(result.access_token).toBe("new_access_token");
    });

    it("should throw UnauthorizedException on invalid refresh token", async () => {
      mockJwtService.verify.mockImplementation(() => {
        throw new Error("jwt expired");
      });

      await expect(service.refresh("bad_token")).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it("should throw UnauthorizedException when refresh token is revoked (not in Redis)", async () => {
      mockJwtService.verify.mockReturnValue({
        sub: "user-1",
        jti: "token-id-1",
      });
      mockRedis.get.mockResolvedValue(null);

      await expect(service.refresh("revoked_token")).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });
  });
});
