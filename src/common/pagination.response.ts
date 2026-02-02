export interface PaginationResponse<T> {
  message: string;
  data: T[];
  metadata: {
    page: number;
    perPage: number;
    total: number;
    pages: number;
  };
}
