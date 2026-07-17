import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";

import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtPayload } from "../auth/interfaces/jwt-payload.interface";

import { KycService } from "./kyc.service";
import { HyperVergeWebhookDto } from "./dto/kyc.dto";

@ApiTags("kyc")
@Controller("kyc")
export class KycController {
  constructor(private readonly service: KycService) {}

  @Post("initiate")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Initiate KYC verification",
    description:
      "Creates a HyperVerge session and returns the SDK token. " +
      "Pass the token to the mobile HyperVerge SDK to launch the in-app KYC flow.",
  })
  initiate(@CurrentUser() user: JwtPayload) {
    return this.service.initiateKyc(user.sub);
  }

  @Get("status")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Get current KYC status for the authenticated worker",
  })
  getStatus(@CurrentUser() user: JwtPayload) {
    return this.service.getStatus(user.sub);
  }

  /**
   * HyperVerge calls this endpoint when the KYC flow completes.
   * The controller just validates the schema and delegates to the service.
   * In production this should be protected by IP allowlisting at the ALB/WAF level.
   * We intentionally do NOT guard with JwtAuthGuard here.
   */
  @Post("webhook/hyperverge")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      "HyperVerge webhook receiver (called by HyperVerge, not by clients)",
  })
  handleWebhook(@Body() dto: HyperVergeWebhookDto) {
    // Fire-and-forget — respond 200 immediately so HyperVerge doesn't retry
    void this.service.processKycCallback({
      transactionId: dto.transactionId,
      status: dto.status,
    });
    return { received: true };
  }
}
