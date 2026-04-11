import { marker as T } from '@biesbjerg/ngx-translate-extract-marker';

export const helptextCloudBackup = {
  introHeading: T('Getting Started with TrueCloud Backup'),
  introMessage: T('TrueCloud Backup backs up data to the decentralized storage network provided by Storj. Before configuring a backup task, you need a Storj account and cloud credentials set up in TrueNAS.'),
  createStorjAccountLink: T('Create a Storj account'),
  viewDocumentationLink: T('View documentation'),

  s3IntroHeading: T('Getting Started with S3-Compatible TrueCloud Backup'),
  s3IntroMessage: T('TrueCloud Backup can back up data to any S3-compatible object storage, including AWS S3, Backblaze B2 (S3-compatible endpoint), and MinIO. Select an existing S3-compatible cloud credential and configure the target bucket below. For Backblaze B2, use your S3-compatible endpoint (e.g. s3.us-west-004.backblazeb2.com).'),

  providerType: T('Provider'),
  providerTypeTooltip: T('Select the backup destination provider. Choose Storj for the TrueNAS-integrated Storj offering, or S3-Compatible for AWS S3, Backblaze B2 (S3 endpoint), MinIO, and other S3-compatible services.'),

  local: T('Local'),
  remote: T('Remote'),
  advancedOptions: T('Advanced Options'),
  advancedRemoteOptions: T('Advanced Remote Options'),
  taskSettings: T('Task Settings'),
  control: T('Control'),

  sourcePath: T('Source Path'),
  sourcePathTooltip: T('Select the directories or files to be sent to the cloud for backup.'),

  cachePath: T('Cache Path'),
  cachePathTooltip: T('Select the directory to store the cache files. This is used to\
 speed up the backup process. If not set, performance may degrade.'),

  credentials: T('Credentials'),
  credentialsTooltip: T('Select the cloud storage provider credentials from the list of available Cloud Credentials.'),

  bucket: T('Bucket'),
  bucketTooltip: T('Enter the name of the S3-compatible bucket to back up to. The bucket must already exist.'),

  enabled: T('Enabled'),

  newBucket: T('New Bucket Name'),
  newBucketTooltip: T('Enter the name of the new bucket. Only lowercase letters, numbers, and hyphens are allowed.'),

  folder: T('Folder'),
  folderTooltip: T('Select the folder to store the backup data.'),

  s3BucketPrefix: T('Prefix'),
  s3BucketPrefixTooltip: T('Optional path prefix within the bucket (e.g. backups/myserver). Leave empty to use the bucket root.'),

  s3Endpoint: T('Endpoint URL'),
  s3EndpointTooltip: T('Optional custom S3 endpoint URL. Required for non-AWS providers such as Backblaze B2 (e.g. https://s3.us-west-004.backblazeb2.com) or MinIO.'),

  s3Region: T('Region'),
  s3RegionTooltip: T('Optional S3 region override (e.g. us-east-1). Leave empty to use the default region for the endpoint.'),

  s3UsePathStyle: T('Use Path-Style Endpoint'),
  s3UsePathStyleTooltip: T('Enable path-style S3 access (bucket name is part of the URL path rather than the hostname). Required for some S3-compatible providers such as MinIO.'),

  name: T('Name'),

  preScript: T('Pre-script'),
  preScriptTooltip: T('Script to execute before running sync.'),

  postScript: T('Post-script'),
  postScriptTooltip: T('Script to execute after running sync.'),

  useSnapshot: T('Use Snapshot'),
  useSnapshotTooltip: T('Set to take a snapshot of the dataset before a <i>PUSH</i>.'),

  absolutePaths: T('Use Absolute Paths'),
  absolutePathsTooltip: T('Determines whether restic backup will contain absolute or relative paths'),

  exclude: T('Exclude'),
  excludeTooltip: T('List of files and directories to exclude from backup.<br>\
 Separate entries by pressing <code>Enter</code>. See\
 <a href="https://restic.readthedocs.io/en/latest/040_backup.html#excluding-files" target="_blank">restic exclude patterns</a>\
 for more details about the <code>--exclude</code> option.'),

  keepLast: T('Keep Last'),
  keepLastTooltip: T('Enter the number of last kept backups.'),

  password: T('Password'),
  schedule: T('Schedule'),

  rateLimit: T('Rate Limit'),
  rateLimitTooltip: T('Rate limit for the backup process in KiB/s. Leave empty for no rate limit.'),

  transferSetting: T('Transfer Setting'),
};
