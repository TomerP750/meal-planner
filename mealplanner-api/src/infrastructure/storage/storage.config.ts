import { ConfigService } from '@nestjs/config';
import { S3Disk, type StorageModuleOptions } from '@nestjs/storage';
import type { Env } from '../../config/env.schemas';

export function createStorageOptions(
  config: ConfigService<Env, true>,
): StorageModuleOptions {
  const endpoint = config.get('SUPABASE_BUCKET_ENDPOINT', { infer: true });

  return {
    default: 'avatars',
    disks: {
      // Supabase Storage, through its S3-compatible API.
      avatars: new S3Disk({
        // S3Disk refuses an endpoint with a path, and Supabase's is /storage/v1/s3:
        // bucket + prefix rebuild it as /storage/v1/s3/avatars/<key>.
        endpoint: new URL(endpoint).origin,
        bucket: 'storage',
        prefix: 'v1/s3/avatars/',
        forcePathStyle: true,
        region: config.get('SUPABASE_BUCKET_REGION', { infer: true }),
        credentials: {
          accessKeyId: config.get('SUPABASE_BUCKET_ACCESS_KEY_ID', {
            infer: true,
          }),
          secretAccessKey: config.get('SUPABASE_BUCKET_SECRET_ACCESS_KEY', {
            infer: true,
          }),
        },
        publicUrl: config.get('AVATARS_PUBLIC_URL', { infer: true }),
        timeout: '10s',
      }),
    },
  };
}
