import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";

import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtPayload } from "../auth/interfaces/jwt-payload.interface";

import { BidsService } from "./bids.service";
import { CreateBidDto } from "./dto/create-bid.dto";

@ApiTags("bids")
@Controller("bids")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class BidsController {
  constructor(private readonly service: BidsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Submit a bid on a job (worker)",
    description: "Worker must have approved KYC to bid.",
  })
  submitBid(@CurrentUser() user: JwtPayload, @Body() dto: CreateBidDto) {
    return this.service.submitBid(user.sub, dto);
  }

  @Get("mine")
  @ApiOperation({ summary: "Get my bids (worker view)" })
  listMyBids(@CurrentUser() user: JwtPayload) {
    return this.service.listMyBids(user.sub);
  }

  @Get("job/:jobId")
  @ApiOperation({ summary: "List bids for a job (customer only)" })
  listBidsForJob(
    @CurrentUser() user: JwtPayload,
    @Param("jobId", ParseUUIDPipe) jobId: string,
  ) {
    return this.service.listBidsForJob(jobId, user.sub);
  }

  @Post(":id/accept")
  @ApiOperation({
    summary: "Accept a bid (customer only) — job transitions to MATCHED",
  })
  acceptBid(
    @CurrentUser() user: JwtPayload,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.service.acceptBid(id, user.sub);
  }

  @Delete(":id/withdraw")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Withdraw a bid (worker only)" })
  withdrawBid(
    @CurrentUser() user: JwtPayload,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.service.withdrawBid(id, user.sub);
  }
}
