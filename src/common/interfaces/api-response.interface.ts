export interface ApiResponse<T = any> {
  responseCode: number;
  data?: T;
  message: string;
}
