import {
  Controller,
  Get,
  ParseFilePipe,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiPayloadTooLargeResponse,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { PresignedUrlResponseDto } from './presigned-url-response.dto';
import { UploadResponseDto } from './upload-response.dto';
import { UploadService } from './upload.service';

@ApiTags('upload')
@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload a single file to S3 (max 10 MB)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiCreatedResponse({ type: UploadResponseDto })
  @ApiBadRequestResponse({ description: 'No file provided' })
  @ApiPayloadTooLargeResponse({ description: 'File exceeds 10 MB' })
  @ApiInternalServerErrorResponse({ description: 'S3 upload failed' })
  uploadFile(
    @UploadedFile(new ParseFilePipe()) file: Express.Multer.File,
  ): Promise<UploadResponseDto> {
    return this.uploadService.upload(file);
  }

  @Get('presigned-url')
  @ApiOperation({
    summary: 'Get a temporary (presigned) URL to view an uploaded file',
  })
  @ApiQuery({
    name: 'key',
    description: 'S3 object key returned by POST /upload',
    example: 'uploads/3f2b8c1e-9d4a-4f6b-8e2a-1c5d7e9f0a1b.jpeg',
  })
  @ApiOkResponse({ type: PresignedUrlResponseDto })
  @ApiBadRequestResponse({ description: 'Missing or invalid key' })
  @ApiNotFoundResponse({ description: 'Object does not exist' })
  getPresignedUrl(@Query('key') key: string): Promise<PresignedUrlResponseDto> {
    return this.uploadService.getPresignedUrl(key);
  }
}
