import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectPinoLogger, PinoLogger } from "nestjs-pino";

@Injectable()
export class SmsService {
  constructor(
    @InjectPinoLogger(SmsService.name) private readonly logger: PinoLogger,
    private readonly config: ConfigService,
  ) {}

  async sendOtp(phone: string, otp: string): Promise<void> {
    if (this.config.get<string>("NODE_ENV") !== "production") {
      // In development/test: log OTP to console so developers can use it
      this.logger.info({ phone, otp }, "SMS stub: OTP (dev mode — not sent)");
      return;
    }

    // TODO (Week 3): Implement MSG91 OTP API integration
    // Reference: https://docs.msg91.com/reference/send-otp
    const apiKey = this.config.get<string>("MSG91_API_KEY");
    const senderId = this.config.get<string>("MSG91_SENDER_ID", "KAAMWL");
    const templateId = this.config.get<string>("MSG91_TEMPLATE_ID");

    if (!apiKey || !templateId) {
      this.logger.error({ phone }, "MSG91 not configured — OTP not sent");
      throw new Error("SMS service not configured");
    }

    const response = await fetch("https://api.msg91.com/api/v5/otp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        authkey: apiKey,
      },
      body: JSON.stringify({
        template_id: templateId,
        mobile: phone.replace("+", ""),
        sender: senderId,
        otp,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      this.logger.error(
        { phone, status: response.status, body },
        "MSG91 OTP send failed",
      );
      throw new Error("Failed to send OTP");
    }

    this.logger.info({ phone }, "OTP sent via MSG91");
  }
}
