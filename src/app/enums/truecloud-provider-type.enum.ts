import { marker as T } from '@biesbjerg/ngx-translate-extract-marker';

export enum TrueCloudProviderType {
  Storj = 'storj',
  S3Compatible = 's3_compatible',
}

export const trueCloudProviderTypeLabels = new Map<TrueCloudProviderType, string>([
  [TrueCloudProviderType.Storj, T('Storj')],
  [TrueCloudProviderType.S3Compatible, T('S3-Compatible (AWS, Backblaze B2, MinIO, etc.)')],
]);
