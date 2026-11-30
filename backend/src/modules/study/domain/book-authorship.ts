export interface BookAuthorship {
  readonly bookCode: string;
  readonly summary: string;
  readonly classification: 'traditional' | 'identified' | 'multiple' | 'unknown';
  readonly sources: readonly { readonly title: string; readonly url: string }[];
  readonly catalogVersion: string;
}
