import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";

import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { JwtPayload } from "../auth/interfaces/jwt-payload.interface";

import { WorkersService } from "./workers.service";
import { UpdateWorkerProfileDto } from "./dto/update-worker-profile.dto";
import { UpdateCategoriesDto } from "./dto/update-categories.dto";
import { ConfirmPhotoDto, PhotoUploadRequestDto } from "./dto/photo-upload.dto";

@ApiTags("workers")
@Controller("workers")
export class WorkersController {
  constructor(private readonly service: WorkersService) {}

  // ── My profile (authenticated worker) ────────────────────────────────────

  @Get("me/profile")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get my worker profile" })
  getMyProfile(@CurrentUser() user: JwtPayload) {
    return this.service.getProfile(user.sub);
  }

  @Put("me/profile")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Create or update worker profile",
    description:
      "Creates a worker record on first call. Also upgrades user role to 'worker'.",
  })
  upsertProfile(
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateWorkerProfileDto,
  ) {
    return this.service.createOrUpdateProfile(user.sub, dto);
  }

  @Put("me/categories")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Replace skill categories",
    description:
      "Full replacement. Pass an empty array to remove all categories.",
  })
  updateCategories(
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateCategoriesDto,
  ) {
    return this.service.updateCategories(user.sub, dto);
  }

  // ── Portfolio photos ──────────────────────────────────────────────────────

  @Post("me/photos/upload-url")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Request a presigned S3 URL for photo upload",
    description:
      "Returns a PUT URL valid for 15 minutes. After uploading directly to S3, " +
      "call POST /workers/me/photos/confirm to register the photo.",
  })
  requestUploadUrl(
    @CurrentUser() user: JwtPayload,
    @Body() dto: PhotoUploadRequestDto,
  ) {
    return this.service.requestPhotoUpload(user.sub, dto);
  }

  @Post("me/photos/confirm")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Confirm a successfully uploaded portfolio photo" })
  confirmPhoto(@CurrentUser() user: JwtPayload, @Body() dto: ConfirmPhotoDto) {
    return this.service.confirmPhoto(user.sub, dto);
  }

  @Delete("me/photos/:id")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a portfolio photo" })
  deletePhoto(
    @CurrentUser() user: JwtPayload,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.service.deletePhoto(user.sub, id);
  }

  // ── Public endpoints ──────────────────────────────────────────────────────

  @Get("categories")
  @ApiOperation({ summary: "List all active service categories" })
  listCategories() {
    return this.service.listCategories();
  }

  @Get(":id/profile")
  @ApiOperation({ summary: "Get a worker's public profile by worker ID" })
  getPublicProfile(@Param("id", ParseUUIDPipe) id: string) {
    return this.service.getPublicProfile(id);
  }

  @Patch("me/availability")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: "Toggle availability (shortcut for updating is_available)",
  })
  updateAvailability(
    @CurrentUser() user: JwtPayload,
    @Body() dto: Pick<UpdateWorkerProfileDto, "is_available">,
  ) {
    return this.service.createOrUpdateProfile(user.sub, dto);
  }
}
