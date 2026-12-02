import { ApiProperty } from '@nestjs/swagger';

export class UploadResponseDto {
  @ApiProperty({ example: 'report.pdf' })
  originalName: string;

  @ApiProperty({ example: 'uploads/3f2b8c1e-9d4a-4f6b-8e2a-1c5d7e9f0a1b.pdf' })
  key: string;

  @ApiProperty({ example: 'my-bucket' })
  bucket: string;

  @ApiProperty({ example: 'application/pdf' })
  mimetype: string;

  @ApiProperty({ example: 102400, description: 'Size in bytes' })
  size: number;

  @ApiProperty({
    example:
      'https://my-bucket.s3.ap-south-1.amazonaws.com/uploads/3f2b8c1e-9d4a-4f6b-8e2a-1c5d7e9f0a1b.pdf',
    description:
      'Object URL. Only publicly reachable if the bucket policy allows it.',
  })
  url: string;
}
