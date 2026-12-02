import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { MAX_FILE_SIZE } from './upload.constants';
import { UploadController } from './upload.controller';
import { UploadService } from './upload.service';

@Module({
  imports: [
    // No storage configured -> multer keeps the file in memory (file.buffer),
    // which UploadService then sends to S3.
    MulterModule.register({ limits: { fileSize: MAX_FILE_SIZE } }),
  ],
  controllers: [UploadController],
  providers: [UploadService],
})
export class UploadModule {}
