import { Global, Module } from '@nestjs/common';
import { R2StorageService, StorageService } from './storage.service';
@Global() @Module({ providers: [{ provide: StorageService, useClass: R2StorageService }], exports: [StorageService] }) export class StorageModule {}
