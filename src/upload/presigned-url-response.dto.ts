import { ApiProperty } from '@nestjs/swagger';

export class PresignedUrlResponseDto {
  @ApiProperty({ example: 'uploads/3f2b8c1e-9d4a-4f6b-8e2a-1c5d7e9f0a1b.jpeg' })
  key: string;

  @ApiProperty({
    example:
      'https://my-bucket.s3.ap-south-1.amazonaws.com/uploads/3f2b8c1e-9d4a-4f6b-8e2a-1c5d7e9f0a1b.jpeg?X-Amz-Algorithm=...',
    description: 'Temporary URL to view the object. Open it in a browser.',
  })
  url: string;

  @ApiProperty({ example: 3600, description: 'Seconds until the URL expires' })
  expiresIn: number;

  @ApiProperty({ example: '2026-12-02T11:00:00.000Z' })
  expiresAt: string;

  @ApiProperty({ example: 'image/jpeg' })
  contentType?: string;

  @ApiProperty({ example: 121504, description: 'Size in bytes' })
  size?: number;
}
