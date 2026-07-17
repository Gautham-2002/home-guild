import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
  Version,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import type { AuthTokensDto } from "@kaamwala/shared-types";
import type { ApiResponse as ApiEnvelope } from "@kaamwala/shared-types";

import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";

import { AuthService } from "./auth.service";
import { SendOtpDto } from "./dto/send-otp.dto";
import { VerifyOtpDto } from "./dto/verify-otp.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import type { User } from "./entities/user.entity";


@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("otp/send")
  @Version("1")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Request an OTP",
    description:
      "Sends a 6-digit OTP to the given phone number. Rate-limited to 3 per hour.",
  })
  @ApiResponse({ status: 200, description: "OTP sent" })
  @ApiResponse({ status: 429, description: "Rate limit exceeded" })
  async sendOtp(
    @Body() dto: SendOtpDto,
  ): Promise<ApiEnvelope<{ message: string }>> {
    await this.authService.sendOtp(dto.phone);
    return { data: { message: "OTP sent" }, error: null, meta: null };
  }

  @Post("otp/verify")
  @Version("1")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Verify OTP and get tokens",
    description:
      "Verifies the OTP. Creates a new user if the phone number is new. Returns JWT access + refresh tokens.",
  })
  @ApiResponse({ status: 200, description: "Tokens issued" })
  @ApiResponse({ status: 401, description: "Invalid or expired OTP" })
  async verifyOtp(
    @Body() dto: VerifyOtpDto,
  ): Promise<ApiEnvelope<AuthTokensDto>> {
    const tokens = await this.authService.verifyOtp(
      dto.phone,
      dto.otp,
      dto.device_id,
      dto.fcm_token,
    );
    return { data: tokens, error: null, meta: null };
  }

  @Post("refresh")
  @Version("1")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Refresh access token",
    description: "Issues a new access token from a valid refresh token.",
  })
  @ApiResponse({ status: 200, description: "New access token issued" })
  @ApiResponse({ status: 401, description: "Invalid or revoked refresh token" })
  async refresh(
    @Body() dto: RefreshTokenDto,
  ): Promise<ApiEnvelope<{ access_token: string }>> {
    const result = await this.authService.refresh(dto.refresh_token);
    return { data: result, error: null, meta: null };
  }

  @Post("logout")
  @Version("1")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Logout (revoke refresh token)",
    description:
      "Revokes the provided refresh token. Access token expires naturally (15 min).",
  })
  @ApiResponse({ status: 200, description: "Logged out" })
  @ApiResponse({ status: 401, description: "Not authenticated" })
  async logout(
    @CurrentUser() user: User,
    @Body() dto: RefreshTokenDto,
  ): Promise<ApiEnvelope<{ message: string }>> {
    await this.authService.logout(user.id, dto.refresh_token);
    return {
      data: { message: "Logged out successfully" },
      error: null,
      meta: null,
    };
  }
}
