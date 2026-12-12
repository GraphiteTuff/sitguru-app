export interface SearchResource { title: string; description: string; category: string; tags: string[]; keywords: string[]; whyItMatters?: string; sections?: { title: string; body: string; bullets?: string[] }[]; checklist?: string[]; script?: string; proTips?: string[]; }
export interface IndexedResource<T extends SearchResource> { resource: T; title: string; meta: string; body: string; titleWords: string[]; metaWords: string[]; bodyWords: string[]; }
export function indexResource<T extends SearchResource>(resource: T): IndexedResource<T>;
export function rankGuruResources<T extends SearchResource>(index: IndexedResource<T>[], query: string): T[];
