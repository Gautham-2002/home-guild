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
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";

import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtPayload } from "../auth/interfaces/jwt-payload.interface";

import { JobsService } from "./jobs.service";
import { CreateJobDto } from "./dto/create-job.dto";
import { JobFiltersDto } from "./dto/job-filters.dto";

@ApiTags("jobs")
@Controller("jobs")
export class JobsController {
  constructor(private readonly service: JobsService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Post a new job",
    description:
      "Creates a job with status=posted. The job automatically transitions to " +
      "'bidding' when the first bid arrives and expires after 24h if not matched.",
  })
  postJob(@CurrentUser() user: JwtPayload, @Body() dto: CreateJobDto) {
    return this.service.postJob(user.sub, dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "List my jobs (customer view)" })
  listMyJobs(@CurrentUser() user: JwtPayload, @Query() filters: JobFiltersDto) {
    return this.service.listMyJobs(user.sub, filters);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get job details" })
  getJob(@Param("id", ParseUUIDPipe) id: string) {
    return this.service.getJob(id);
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Cancel a job (customer only)" })
  cancelJob(
    @CurrentUser() user: JwtPayload,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.service.cancelJob(id, user.sub);
  }
}
