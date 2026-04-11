import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, signal, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Validators, ReactiveFormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatCard, MatCardContent } from '@angular/material/card';
import { FormBuilder, FormControl } from '@ngneat/reactive-forms';
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { TnBannerComponent, TnBannerActionDirective } from '@truenas/ui-components';
import {
  debounceTime, distinctUntilChanged, filter, map, of, startWith,
} from 'rxjs';
import { slashRootNode } from 'app/constants/basic-root-nodes.constant';
import { RequiresRolesDirective } from 'app/directives/requires-roles/requires-roles.directive';
import { CloudSyncProviderName } from 'app/enums/cloudsync-provider.enum';
import { CloudsyncTransferSetting, cloudsyncTransferSettingLabels } from 'app/enums/cloudsync-transfer-setting.enum';
import { ExplorerNodeType } from 'app/enums/explorer-type.enum';
import { Role } from 'app/enums/role.enum';
import { TrueCloudProviderType, trueCloudProviderTypeLabels } from 'app/enums/truecloud-provider-type.enum';
import { mapToOptions } from 'app/helpers/options.helper';
import { helptextCloudBackup } from 'app/helptext/data-protection/cloud-backup/cloud-backup';
import { CloudBackup, CloudBackupUpdate } from 'app/interfaces/cloud-backup.interface';
import { SelectOption, newOption } from 'app/interfaces/option.interface';
import { ExplorerNodeData, TreeNode } from 'app/interfaces/tree-node.interface';
import { CloudCredentialsSelectComponent } from 'app/modules/forms/custom-selects/cloud-credentials-select/cloud-credentials-select.component';
import { FormActionsComponent } from 'app/modules/forms/ix-forms/components/form-actions/form-actions.component';
import { IxCheckboxComponent } from 'app/modules/forms/ix-forms/components/ix-checkbox/ix-checkbox.component';
import { IxChipsComponent } from 'app/modules/forms/ix-forms/components/ix-chips/ix-chips.component';
import { IxExplorerComponent } from 'app/modules/forms/ix-forms/components/ix-explorer/ix-explorer.component';
import { TreeNodeProvider } from 'app/modules/forms/ix-forms/components/ix-explorer/tree-node-provider.interface';
import { IxFieldsetComponent } from 'app/modules/forms/ix-forms/components/ix-fieldset/ix-fieldset.component';
import { IxInputComponent } from 'app/modules/forms/ix-forms/components/ix-input/ix-input.component';
import { addNewIxSelectValue } from 'app/modules/forms/ix-forms/components/ix-select/ix-select-with-new-option.directive';
import { IxSelectComponent } from 'app/modules/forms/ix-forms/components/ix-select/ix-select.component';
import { IxTextareaComponent } from 'app/modules/forms/ix-forms/components/ix-textarea/ix-textarea.component';
import { FormErrorHandlerService } from 'app/modules/forms/ix-forms/services/form-error-handler.service';
import { SchedulerComponent } from 'app/modules/scheduler/components/scheduler/scheduler.component';
import { crontabToSchedule } from 'app/modules/scheduler/utils/crontab-to-schedule.utils';
import { CronPresetValue } from 'app/modules/scheduler/utils/get-default-crontab-presets.utils';
import { scheduleToCrontab } from 'app/modules/scheduler/utils/schedule-to-crontab.utils';
import { ModalHeaderComponent } from 'app/modules/slide-ins/components/modal-header/modal-header.component';
import { SlideInRef } from 'app/modules/slide-ins/slide-in-ref';
import { SnackbarService } from 'app/modules/snackbar/services/snackbar.service';
import { TestDirective } from 'app/modules/test-id/test.directive';
import { ApiService } from 'app/modules/websocket/api.service';
import { CloudCredentialService } from 'app/services/cloud-credential.service';
import { FilesystemService } from 'app/services/filesystem.service';

type FormValue = CloudBackupFormComponent['form']['value'];

@Component({
  selector: 'ix-cloud-backup-form',
  templateUrl: './cloud-backup-form.component.html',
  styleUrls: ['./cloud-backup-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ModalHeaderComponent,
    MatCard,
    MatCardContent,
    ReactiveFormsModule,
    IxFieldsetComponent,
    IxExplorerComponent,
    CloudCredentialsSelectComponent,
    IxSelectComponent,
    IxInputComponent,
    SchedulerComponent,
    IxCheckboxComponent,
    IxTextareaComponent,
    IxChipsComponent,
    FormActionsComponent,
    RequiresRolesDirective,
    MatButton,
    TestDirective,
    TranslateModule,
    TnBannerComponent,
    TnBannerActionDirective,
  ],
})
export class CloudBackupFormComponent implements OnInit {
  private translate = inject(TranslateService);
  private fb = inject(FormBuilder);
  private api = inject(ApiService);
  private errorHandler = inject(FormErrorHandlerService);
  private snackbar = inject(SnackbarService);
  private filesystemService = inject(FilesystemService);
  private cloudCredentialService = inject(CloudCredentialService);
  slideInRef = inject<SlideInRef<CloudBackup | undefined, CloudBackup>>(SlideInRef);
  private destroyRef = inject(DestroyRef);

  get isNew(): boolean {
    return !this.editingTask;
  }

  get isNewBucketOptionSelected(): boolean {
    return this.form.value.bucket === newOption;
  }

  protected readonly slashRootNode = [slashRootNode];

  get title(): string {
    return this.isNew
      ? this.translate.instant('Add TrueCloud Backup Task')
      : this.translate.instant('Edit TrueCloud Backup Task');
  }

  protected readonly newBucketOption = {
    label: this.translate.instant('Add new'),
    value: newOption,
    disabled: false,
  };

  protected readonly providerOptions$ = of(mapToOptions(trueCloudProviderTypeLabels, this.translate));

  protected readonly storjCredentialProviders = [CloudSyncProviderName.Storj];
  protected readonly s3CredentialProviders = [CloudSyncProviderName.AmazonS3, CloudSyncProviderName.BackblazeB2];

  protected form = this.fb.group({
    provider_type: [TrueCloudProviderType.Storj as TrueCloudProviderType, [Validators.required]],
    path: ['', [Validators.required]],
    cache_path: [null as string | null],
    credentials: new FormControl(null as number | null, [Validators.required]),
    schedule: [CronPresetValue.Daily, [Validators.required]],
    exclude: [[] as string[]],
    pre_script: [''],
    post_script: [''],
    description: ['', [Validators.required]],
    snapshot: [false],
    absolute_paths: [false],
    transfer_setting: [CloudsyncTransferSetting.Default],
    args: [''],
    enabled: [true],
    password: ['', [Validators.required]],
    keep_last: new FormControl(null as number | null, [Validators.required]),
    rate_limit: new FormControl(null as number | null, [Validators.min(1)]),

    folder: ['', [Validators.required]],
    bucket: ['', [Validators.required]],
    bucket_input: ['', [Validators.required]],

    // S3-specific fields
    s3_bucket: ['', [Validators.required]],
    s3_prefix: [''],
    s3_endpoint: [''],
    s3_region: [''],
    s3_use_path_style: [false],
  });

  // Reactive signal tracking the current provider type – used in the template
  // (which uses OnPush) to ensure conditional blocks re-evaluate on change.
  private readonly providerTypeSignal = toSignal(
    this.form.controls.provider_type.valueChanges.pipe(
      startWith(this.form.controls.provider_type.value),
    ),
    { requireSync: true },
  );

  protected readonly isStorjProvider = computed(
    () => this.providerTypeSignal() === TrueCloudProviderType.Storj,
  );

  protected readonly isS3Provider = computed(
    () => this.providerTypeSignal() === TrueCloudProviderType.S3Compatible,
  );

  protected readonly credentialProviders = computed(
    () => (this.isS3Provider() ? this.s3CredentialProviders : this.storjCredentialProviders),
  );

  protected isLoading = signal(false);
  editingTask: CloudBackup | undefined;
  private isSettingUpEdit = false;

  bucketOptions$ = of<SelectOption[]>([]);
  transferSettings$ = this.api.call('cloud_backup.transfer_setting_choices').pipe(
    map((availableSettings) => {
      const allOptions = mapToOptions(cloudsyncTransferSettingLabels, this.translate);
      return allOptions.filter((option) => availableSettings.includes(option.value as CloudsyncTransferSetting));
    }),
  );

  fileNodeProvider: TreeNodeProvider;
  directoriesNodeProvider: TreeNodeProvider;
  bucketNodeProvider: TreeNodeProvider;

  readonly newOption = newOption;
  protected readonly requiredRoles = [Role.CloudBackupWrite];
  protected readonly CloudSyncProviderName = CloudSyncProviderName;
  protected readonly TrueCloudProviderType = TrueCloudProviderType;

  readonly helptext = helptextCloudBackup;
  readonly storjAccountUrl = 'https://www.storj.io/get-started';
  readonly documentationUrl = 'https://www.truenas.com/docs/scale/scaletutorials/dataprotection/truecloudtasks/';

  constructor() {
    const slideInRef = this.slideInRef;

    this.slideInRef.requireConfirmationWhen(() => {
      return of(this.form.dirty);
    });
    this.editingTask = slideInRef.getData();
  }

  ngOnInit(): void {
    this.setFileNodeProvider();
    this.setDirectoriesNodeProvider();
    this.setBucketNodeProvider();

    this.listenForProviderTypeChanges();
    this.listenForCredentialsChanges();
    this.listenForBucketChanges();
    this.listenForBucketInputChanges();

    if (this.editingTask) {
      this.setTaskForEdit(this.editingTask);
      this.form.controls.absolute_paths.disable();
    } else {
      this.listenForTakeSnapshotChanges();
      this.applyProviderDefaults(TrueCloudProviderType.Storj);
    }
  }

  loadBucketOptions(credentialId: number): void {
    this.isLoading.set(true);
    this.cloudCredentialService.getBuckets(credentialId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (buckets) => {
          const bucketOptions = buckets.map((bucket) => ({
            label: bucket.Name,
            value: bucket.Path,
            disabled: !bucket.Enabled,
          }));
          bucketOptions.unshift(this.newBucketOption);
          this.bucketOptions$ = of(bucketOptions);
          this.isLoading.set(false);
          this.form.controls.bucket.enable();
          this.form.controls.bucket_input.disable();
        },
        error: (error: unknown) => {
          this.errorHandler.handleValidationErrors(error, this.form);
          this.bucketOptions$ = of([this.newBucketOption]);
          this.isLoading.set(false);
        },
      });
  }

  getBucketsNodeProvider(): TreeNodeProvider {
    return (node: TreeNode<ExplorerNodeData>) => {
      let bucket = '';
      if (this.form.controls.bucket.enabled && this.form.value.bucket !== newOption) {
        bucket = this.form.controls.bucket.value;
      } else if (this.form.controls.bucket_input.enabled) {
        bucket = this.form.controls.bucket_input.value;
      }

      const data = {
        credentials: this.form.controls.credentials.value,
        attributes: {
          bucket,
          folder: node.data.path,
        },
        args: '',
      };

      if (bucket === '') {
        delete data.attributes.bucket;
      }

      return this.api.call('cloudsync.list_directory', [data]).pipe(
        map((listing) => {
          const nodes: ExplorerNodeData[] = [];

          listing.forEach((file) => {
            if (file.IsDir) {
              nodes.push({
                path: `${data.attributes.folder}/${file.Name}`.replace(/\/+/g, '/'),
                name: file.Decrypted ? file.Decrypted : file.Name,
                type: ExplorerNodeType.Directory,
                hasChildren: true,
              });
            }
          });

          return nodes;
        }),
      );
    };
  }

  setTaskForEdit(editingTask: CloudBackup): void {
    const providerType = editingTask.provider_type || TrueCloudProviderType.Storj;

    // Emit the provider type change so the providerTypeSignal updates and the
    // listener calls applyProviderDefaults. The isSettingUpEdit flag prevents the
    // listener from resetting the credentials value.
    this.isSettingUpEdit = true;
    this.form.controls.provider_type.setValue(providerType);
    this.isSettingUpEdit = false;

    this.form.patchValue({
      path: editingTask.path,
      cache_path: editingTask.cache_path,
      credentials: editingTask.credentials.id,
      schedule: scheduleToCrontab(editingTask.schedule) as CronPresetValue,
      exclude: editingTask.exclude,
      pre_script: editingTask.pre_script,
      post_script: editingTask.post_script,
      description: editingTask.description,
      snapshot: editingTask.snapshot,
      absolute_paths: editingTask.absolute_paths,
      transfer_setting: editingTask.transfer_setting,
      args: editingTask.args,
      enabled: editingTask.enabled,
      password: editingTask.password,
      keep_last: editingTask.keep_last ?? null,
      rate_limit: editingTask.rate_limit,
    });

    if (providerType === TrueCloudProviderType.S3Compatible) {
      this.form.patchValue({
        s3_bucket: (editingTask.attributes.bucket as string) || '',
        s3_prefix: (editingTask.attributes.folder as string) || '',
        s3_endpoint: (editingTask.attributes.endpoint as string) || '',
        s3_region: (editingTask.attributes.region as string) || '',
        s3_use_path_style: (editingTask.attributes.use_path_style as boolean) || false,
      });
    } else {
      this.form.patchValue({
        folder: editingTask.attributes.folder as string,
        bucket: editingTask.attributes.bucket === newOption ? '' : editingTask.attributes.bucket as string || '',
      });
    }
  }

  onSubmit(): void {
    const payload = this.prepareData(this.form.value);
    let request$ = this.api.call('cloud_backup.create', [payload]);

    this.isLoading.set(true);

    if (this.editingTask) {
      request$ = this.api.call('cloud_backup.update', [this.editingTask.id, payload]);
    }

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response: CloudBackup) => {
        if (this.isNew) {
          this.snackbar.success(this.translate.instant('Task created'));
        } else {
          this.snackbar.success(this.translate.instant('Task updated'));
        }
        this.isLoading.set(false);
        this.slideInRef.close({ response });
      },
      error: (error: unknown) => {
        this.isLoading.set(false);
        this.errorHandler.handleValidationErrors(error, this.form);
      },
    });
  }

  private listenForProviderTypeChanges(): void {
    this.form.controls.provider_type.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((providerType) => {
        // During edit setup, skip resetting credentials/defaults – setTaskForEdit manages state.
        if (this.isSettingUpEdit) {
          return;
        }
        this.form.controls.credentials.patchValue(null);
        this.applyProviderDefaults(providerType as TrueCloudProviderType);
      });
  }

  private applyProviderDefaults(providerType: TrueCloudProviderType): void {
    if (providerType === TrueCloudProviderType.S3Compatible) {
      this.form.controls.s3_bucket.enable();
      this.form.controls.s3_bucket.addValidators(Validators.required);
      this.form.controls.folder.disable();
      this.form.controls.folder.clearValidators();
      this.form.controls.bucket.disable();
      this.form.controls.bucket_input.disable();
    } else {
      this.form.controls.s3_bucket.disable();
      this.form.controls.s3_bucket.clearValidators();
      this.form.controls.folder.disable();
      this.form.controls.folder.addValidators(Validators.required);
      this.form.controls.bucket.disable();
      this.form.controls.bucket_input.disable();
    }
    this.form.controls.s3_bucket.updateValueAndValidity();
    this.form.controls.folder.updateValueAndValidity();
    this.form.controls.bucket.updateValueAndValidity();
  }

  private listenForCredentialsChanges(): void {
    this.form.controls.credentials.valueChanges
      .pipe(
        filter((credentialId) => credentialId?.toString() !== addNewIxSelectValue),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((credentialId) => {
        if (credentialId !== (this.editingTask?.credentials?.id || null)) {
          this.form.controls.bucket.patchValue('');
        }

        this.form.controls.bucket_input.disable();

        if (credentialId && this.isStorjProvider()) {
          this.form.controls.folder.enable();
          this.form.controls.bucket.enable();
          this.loadBucketOptions(credentialId);
        } else if (!credentialId && this.isStorjProvider()) {
          this.form.controls.folder.disable();
          this.form.controls.bucket.disable();
        }
      });
  }

  private listenForBucketChanges(): void {
    this.form.controls.bucket.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => {
        if (value === newOption) {
          this.form.controls.bucket_input.patchValue('');
          this.form.controls.bucket_input.enable();
        } else {
          this.form.controls.bucket_input.disable();
        }
        this.setBucketNodeProvider();
      });
  }

  private listenForBucketInputChanges(): void {
    this.form.controls.bucket_input.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.setBucketNodeProvider();
      });
  }

  private listenForTakeSnapshotChanges(): void {
    this.form.controls.snapshot.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((takeSnapshot) => {
        if (takeSnapshot) {
          this.form.controls.absolute_paths.setValue(false);
          this.form.controls.absolute_paths.disable();
        } else {
          this.form.controls.absolute_paths.enable();
        }
      });
  }

  private prepareData(formValue: FormValue): CloudBackupUpdate {
    let attributes: CloudBackupUpdate['attributes'];

    if (formValue.provider_type === TrueCloudProviderType.S3Compatible) {
      attributes = {
        bucket: formValue.s3_bucket || '',
        folder: formValue.s3_prefix || '',
        ...(formValue.s3_endpoint ? { endpoint: formValue.s3_endpoint } : {}),
        ...(formValue.s3_region ? { region: formValue.s3_region } : {}),
        ...(formValue.s3_use_path_style ? { use_path_style: true } : {}),
      };
    } else {
      attributes = {
        folder: formValue.folder,
        bucket: this.form.value.bucket_input && this.isNewBucketOptionSelected
          ? this.form.value.bucket_input
          : formValue.bucket,
      };
    }

    const {
      // eslint-disable-next-line @typescript-eslint/naming-convention
      folder, bucket, bucket_input, s3_bucket, s3_prefix, s3_endpoint, s3_region, s3_use_path_style, ...restOfValues
    } = formValue;

    const value: CloudBackupUpdate = {
      ...restOfValues,
      attributes,
      include: [],
      schedule: crontabToSchedule(formValue.schedule),
    };

    return value;
  }

  private setFileNodeProvider(): void {
    this.fileNodeProvider = this.filesystemService.getFilesystemNodeProvider({
      datasetsAndZvols: true,
    });
  }

  private setDirectoriesNodeProvider(): void {
    this.directoriesNodeProvider = this.filesystemService.getFilesystemNodeProvider({
      directoriesOnly: true,
    });
  }

  private setBucketNodeProvider(): void {
    this.bucketNodeProvider = this.getBucketsNodeProvider();
  }
}
