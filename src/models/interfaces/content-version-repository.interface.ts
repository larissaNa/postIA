import type { ContentVersion, ContentEntityType, CreateContentVersionDTO } from '../types';

export interface IContentVersionRepository {
  create(version: CreateContentVersionDTO): Promise<ContentVersion>;
  findByContent(contentType: ContentEntityType, contentId: string): Promise<ContentVersion[]>;
  findById(id: string): Promise<ContentVersion | null>;
  getLatestVersion(contentType: ContentEntityType, contentId: string): Promise<number>;
}
