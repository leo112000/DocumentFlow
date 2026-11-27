export interface EntityDto<T = number> {
  id: T;
}

export interface PagedResultDto<T> {
  totalCount: number;
  items: T[];
}

export interface PagedFilterAndSortedRequest {
  maxResultCount: number;
  skipCount: number;
  keyword?: string;
}
