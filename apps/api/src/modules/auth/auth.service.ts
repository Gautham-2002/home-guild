import { createHash } from "crypto";

import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { InjectPinoLogger, PinoLogger } from "nestjs-pino";
import { Repository } from "typeorm";
import { v4 as uuidv4 } from "uuid";
import type Redis from "ioredis";
import {
  UserRole,
  type AuthTokensDto,
  type UserDto,
} from "@kaamwala/shared-types";
import {
  OTP_TTL_SECONDS,
  OTP_MAX_ATTEMPTS,
  OTP_RATE_LIMIT_HOUR,
  ACCESS_TOKEN_TTL,
  REFRESH_TOKEN_TTL,
  REFRESH_TOKEN_TTL_SEC,
} from "@kaamwala/shared-constants";

import { REDIS_CLIENT } from "../../common/redis/redis.constants";

import { User } from "./entities/user.entity";
import { SmsService } from "./sms/sms.service";
import { normaliseIndianPhone, getHourBucket } from "./helpers/phone.helper";
import type { JwtPayload } from "./interfaces/jwt-payload.interface";

interface OtpRecord {
  otp: string;
  attempts: number;
  created_at: number;
}

interface RefreshRecord {
  token: string; // SHA-256 hash of the refresh token
  device_id: string;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

@Injectable()
export class AuthService {
  constructor(
    @InjectPinoLogger(AuthService.name) private readonly logger: PinoLogger,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly smsService: SmsService,
  ) {}

  async sendOtp(phone: string): Promise<void> {
    const normalised = normaliseIndianPhone(phone);

    // Rate limit: max 3 OTPs per phone per hour
    const hourKey = `otp:rate:${normalised}:${getHourBucket()}`;
    const count = await this.redis.incr(hourKey);
    await this.redis.expire(hourKey, 3600);

    if (count > OTP_RATE_LIMIT_HOUR) {
      throw new HttpException(
        "OTP limit reached. Try again in an hour.",
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    const otpData: OtpRecord = { otp, attempts: 0, created_at: Date.now() };
    await this.redis.setex(
      `otp:${normalised}`,
      OTP_TTL_SECONDS,
      JSON.stringify(otpData),
    );

    await this.smsService.sendOtp(normalised, otp);
    this.logger.info({ phone: normalised }, "OTP sent");
  }

  async verifyOtp(
    phone: string,
    otp: string,
    deviceId: string,
    fcmToken?: string,
  ): Promise<AuthTokensDto> {
    const normalised = normaliseIndianPhone(phone);
    const stored = await this.redis.get(`otp:${normalised}`);

    if (!stored) {
      throw new UnauthorizedException(
        "OTP expired or not found. Please request a new OTP.",
      );
    }

    const otpData: OtpRecord = JSON.parse(stored) as OtpRecord;

    // Increment attempt count BEFORE checking (prevents timing attacks)
    otpData.attempts += 1;

    if (otpData.attempts > OTP_MAX_ATTEMPTS) {
      await this.redis.del(`otp:${normalised}`);
      throw new UnauthorizedException(
        "Too many incorrect attempts. Please request a new OTP.",
      );
    }

    await this.redis.setex(
      `otp:${normalised}`,
      OTP_TTL_SECONDS,
      JSON.stringify(otpData),
    );

    if (otpData.otp !== otp) {
      throw new UnauthorizedException("Incorrect OTP");
    }

    // OTP correct — delete it (single-use)
    await this.redis.del(`otp:${normalised}`);

    // Find or create user
    let user = await this.userRepo.findOne({ where: { phone: normalised } });
    if (!user) {
      user = await this.userRepo.save(
        this.userRepo.create({ phone: normalised, role: UserRole.CUSTOMER }),
      );
      this.logger.info(
        { phone: normalised, userId: user.id },
        "New user created",
      );
    }

    // Update FCM token and last login
    const updates: Partial<User> = { last_login_at: new Date() };
    if (fcmToken) {
      updates.fcm_token = fcmToken;
    }
    await this.userRepo.update(user.id, updates);

    this.logger.info(
      { userId: user.id, phone: normalised, deviceId },
      "OTP verified",
    );
    return this.generateTokenPair(user, deviceId);
  }

  async refresh(refreshToken: string): Promise<{ access_token: string }> {
    let payload: JwtPayload & { jti: string };

    try {
      payload = this.jwtService.verify<JwtPayload & { jti: string }>(
        refreshToken,
        {
          secret: this.config.getOrThrow<string>("JWT_REFRESH_SECRET"),
        },
      );
    } catch {
      throw new UnauthorizedException("Invalid or expired refresh token");
    }

    if (!payload.jti) {
      throw new UnauthorizedException("Invalid refresh token format");
    }

    // Verify refresh token is not revoked
    const stored = await this.redis.get(
      `refresh:${payload.sub}:${payload.jti}`,
    );
    if (!stored) {
      throw new UnauthorizedException("Refresh token has been revoked");
    }

    const record: RefreshRecord = JSON.parse(stored) as RefreshRecord;
    if (record.token !== hashToken(refreshToken)) {
      // Token mismatch — possible theft; log and reject
      this.logger.warn(
        { userId: payload.sub, jti: payload.jti },
        "Refresh token hash mismatch — possible theft",
      );
      throw new UnauthorizedException("Invalid refresh token");
    }

    const user = await this.userRepo.findOne({
      where: { id: payload.sub, is_active: true },
    });
    if (!user) {
      throw new UnauthorizedException("User account not found or deactivated");
    }

    const accessPayload: JwtPayload = {
      sub: user.id,
      role: user.role,
      phone: user.phone,
    };
    const accessToken = this.jwtService.sign(accessPayload, {
      expiresIn: ACCESS_TOKEN_TTL,
    });

    return { access_token: accessToken };
  }

  async logout(userId: string, refreshToken: string): Promise<void> {
    try {
      const payload = this.jwtService.verify<JwtPayload & { jti: string }>(
        refreshToken,
        {
          secret: this.config.getOrThrow<string>("JWT_REFRESH_SECRET"),
        },
      );

      if (payload.sub === userId && payload.jti) {
        await this.redis.del(`refresh:${userId}:${payload.jti}`);
        this.logger.info(
          { userId, jti: payload.jti },
          "User logged out — refresh token revoked",
        );
      }
    } catch {
      // If token is invalid/expired, just ignore — already effectively logged out
    }
  }

  async generateTokenPair(
    user: User,
    deviceId?: string,
  ): Promise<AuthTokensDto> {
    const tokenId = uuidv4();

    const accessPayload: JwtPayload = {
      sub: user.id,
      role: user.role,
      phone: user.phone,
    };

    const refreshPayload: JwtPayload & { jti: string } = {
      ...accessPayload,
      jti: tokenId,
    };

    const accessToken = this.jwtService.sign(accessPayload, {
      expiresIn: ACCESS_TOKEN_TTL,
    });

    const refreshToken = this.jwtService.sign(refreshPayload, {
      secret: this.config.getOrThrow<string>("JWT_REFRESH_SECRET"),
      expiresIn: REFRESH_TOKEN_TTL,
    });

    // Store hashed refresh token in Redis for revocation
    const record: RefreshRecord = {
      token: hashToken(refreshToken),
      device_id: deviceId ?? tokenId,
    };
    await this.redis.setex(
      `refresh:${user.id}:${tokenId}`,
      REFRESH_TOKEN_TTL_SEC,
      JSON.stringify(record),
    );

    const userDto: UserDto = {
      id: user.id,
      phone: user.phone,
      role: user.role,
      name: user.name,
      language: user.language as import("@kaamwala/shared-types").Language,
      is_active: user.is_active,
    };

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      user: userDto,
    };
  }
}
