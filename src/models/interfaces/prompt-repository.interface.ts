import type { ContentType, PromptTemplate, UpdatePromptTemplateDTO } from '../types';

export interface IPromptRepository {
  getTemplate(contentType: ContentType): Promise<PromptTemplate>;
  updateTemplate(id: string, template: UpdatePromptTemplateDTO): Promise<PromptTemplate>;
  findAll(): Promise<PromptTemplate[]>;
}
