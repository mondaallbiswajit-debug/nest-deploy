import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { PRESIGNED_URL_EXPIRES_IN, S3_KEY_PREFIX } from './upload.constants';
import { PresignedUrlResponseDto } from './presigned-url-response.dto';
import { UploadResponseDto } from './upload-response.dto';

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);
  private readonly s3: S3Client;
  private readonly bucket: string;
  private readonly region: string;
  private readonly endpoint?: string;

  constructor(config: ConfigService) {
    this.region = config.getOrThrow<string>('AWS_REGION');
    this.bucket = config.getOrThrow<string>('AWS_S3_BUCKET');
    this.endpoint = config.get<string>('AWS_S3_ENDPOINT') || undefined;

    // Credentials come from the AWS default chain: AWS_ACCESS_KEY_ID /
    // AWS_SECRET_ACCESS_KEY env vars, ~/.aws, or the EC2 instance IAM role.
    this.s3 = new S3Client({
      region: this.region,
      ...(this.endpoint && { endpoint: this.endpoint, forcePathStyle: true }),
    });
  }

  async upload(file: Express.Multer.File): Promise<UploadResponseDto> {
    // Never trust the client's filename: store as <prefix><uuid><ext>
    const ext = extname(file.originalname)
      .toLowerCase()
      .replace(/[^a-z0-9.]/g, '');
    const key = `${S3_KEY_PREFIX}${randomUUID()}${ext}`;

    try {
      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
          ContentLength: file.size,
        }),
      );
    } catch (error) {
      this.logger.error(
        `S3 upload failed for key "${key}"`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException('Failed to upload file');
    }

    let response = {
      originalName: file.originalname,
      key,
      bucket: this.bucket,
      mimetype: file.mimetype,
      size: file.size,
      url: this.objectUrl(key),
    };

    console.log('===================');
    console.log('this is response =====>', response);
    console.log('===================');

    return response;
  }

  async getPresignedUrl(key: string): Promise<PresignedUrlResponseDto> {
    this.assertValidKey(key);

    // Check the object exists first, so we return 404 instead of a dead URL.
    let contentType: string | undefined;
    let size: number | undefined;
    try {
      const head = await this.s3.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      contentType = head.ContentType;
      size = head.ContentLength;
    } catch (error) {
      if (
        error instanceof S3ServiceException &&
        error.$metadata.httpStatusCode === 404
      ) {
        throw new NotFoundException(`Object "${key}" not found`);
      }
      this.logger.error(
        `S3 HeadObject failed for key "${key}"`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new InternalServerErrorException('Failed to look up file');
    }

    const url = await getSignedUrl(
      this.s3,
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      { expiresIn: PRESIGNED_URL_EXPIRES_IN },
    );

    return {
      key,
      url,
      expiresIn: PRESIGNED_URL_EXPIRES_IN,
      expiresAt: new Date(
        Date.now() + PRESIGNED_URL_EXPIRES_IN * 1000,
      ).toISOString(),
      contentType,
      size,
    };
  }

  /** Only allow keys inside the uploads/ prefix — not the whole bucket. */
  private assertValidKey(key: string | undefined): asserts key is string {
    if (!key) {
      throw new BadRequestException('Query parameter "key" is required');
    }
    if (!key.startsWith(S3_KEY_PREFIX) || key.includes('..')) {
      throw new BadRequestException(
        `Key must start with "${S3_KEY_PREFIX}" and must not contain ".."`,
      );
    }
  }

  private objectUrl(key: string): string {
    return this.endpoint
      ? `${this.endpoint.replace(/\/$/, '')}/${this.bucket}/${key}`
      : `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`;
  }
}
