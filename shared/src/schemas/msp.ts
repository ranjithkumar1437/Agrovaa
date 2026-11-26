import { z } from 'zod';

export const MspEntrySchema = z.object({
  crop: z.string().trim().min(1),
  varietyNote: z.string().trim().min(1).optional(),
  season: z.string().trim().min(1),
  marketingYear: z.string().trim().min(4),
  pricePerQuintal: z.number().finite().positive(),
  notificationTitle: z.string().trim().min(1),
  url: z
    .string()
    .trim()
    .url('Every MSP entry must include a valid official source URL'),
  effectiveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  lastVerifiedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
});

export type MspEntry = z.infer<typeof MspEntrySchema>;

export const MspCatalogSchema = z.object({
  version: z.string().trim().min(1),
  updatedAt: z.string().min(1),
  entries: z.array(MspEntrySchema).min(1),
});

export type MspCatalog = z.infer<typeof MspCatalogSchema>;
