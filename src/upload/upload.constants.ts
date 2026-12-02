/** Maximum allowed upload size in bytes (10 MB). */
export const MAX_FILE_SIZE = 10 * 1024 * 1024;

/** S3 key prefix ("folder") that uploaded files are stored under. */
export const S3_KEY_PREFIX = 'uploads/';

/** How long a presigned URL stays valid, in seconds (1 hour). */
export const PRESIGNED_URL_EXPIRES_IN = 60 * 60;
