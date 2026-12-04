import { z } from 'zod';

export const CursorPaginationQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CursorPaginationQuery = z.infer<typeof CursorPaginationQuerySchema>;

export interface PaginatedResponse<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export const PagePaginationMetaSchema = z.object({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  total: z.number().int().min(0),
  totalPages: z.number().int().min(1),
  hasNext: z.boolean(),
  hasPrev: z.boolean(),
});
export type PagePaginationMetaDto = z.infer<typeof PagePaginationMetaSchema>;

export interface PaginatedPageResponse<T> {
  items: T[];
  pagination: PagePaginationMetaDto;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'OPTIMISTIC_LOCK_ERROR'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';

export interface ApiError {
  success: false;
  error: {
    code: ApiErrorCode | string;
    message: string;
    details?: unknown;
    correlationId?: string;
  };
}
