import axios, { AxiosInstance } from 'axios';
import FormData from 'form-data';
import * as fs from 'fs';
import * as path from 'path';
import type { GitLabConfig } from './types.js';

/**
 * GitLab API client wrapper
 */
export class GitLabClient {
  private axios: AxiosInstance;
  private graphqlUrl: string;

  constructor(config: GitLabConfig) {
    this.graphqlUrl = `${config.baseUrl.replace(/\/+$/, '')}/api/graphql`;
    this.axios = axios.create({
      baseURL: `${config.baseUrl}/api/v4`,
      headers: {
        'Authorization': `Bearer ${config.token}`,
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Get the underlying axios instance for API calls
   */
  getAxios(): AxiosInstance {
    return this.axios;
  }

  /**
   * Make a GET request to the GitLab API
   */
  async get(endpoint: string): Promise<any> {
    const response = await this.axios.get(endpoint);
    return response.data;
  }

  /**
   * Make a GET request and return both data and headers (for pagination)
   */
  async getWithHeaders(endpoint: string): Promise<{ data: any; headers: Record<string, string> }> {
    const response = await this.axios.get(endpoint);
    return {
      data: response.data,
      headers: response.headers as Record<string, string>,
    };
  }

  /**
   * Make a POST request to the GitLab API
   */
  async post(endpoint: string, data?: any): Promise<any> {
    const response = await this.axios.post(endpoint, data);
    return response.data;
  }

  /**
   * Make a PUT request to the GitLab API
   */
  async put(endpoint: string, data?: any): Promise<any> {
    const response = await this.axios.put(endpoint, data);
    return response.data;
  }

  /**
   * Make a DELETE request to the GitLab API
   */
  async delete(endpoint: string): Promise<any> {
    const response = await this.axios.delete(endpoint);
    return response;
  }

  /**
   * Upload a file to the GitLab API using multipart form data
   */
  async uploadFile(endpoint: string, filePath: string): Promise<any> {
    const formData = new FormData();
    const fileStream = fs.createReadStream(filePath);
    const fileName = path.basename(filePath);

    formData.append('file', fileStream, fileName);

    const response = await this.axios.post(endpoint, formData, {
      headers: {
        ...formData.getHeaders(),
      },
    });
    return response.data;
  }

  /**
   * Execute a GraphQL query/mutation against the GitLab GraphQL API.
   * Throws if the response carries top-level GraphQL errors.
   */
  async graphql<T = any>(query: string, variables?: Record<string, unknown>): Promise<T> {
    let response;
    try {
      response = await this.axios.post(this.graphqlUrl, { query, variables });
    } catch (error: any) {
      const gqlErrors = error?.response?.data?.errors;
      if (Array.isArray(gqlErrors) && gqlErrors.length > 0) {
        throw new Error(`GraphQL error: ${gqlErrors.map((e: any) => e?.message ?? String(e)).join('; ')}`);
      }
      throw error;
    }
    const body = response.data ?? {};
    if (Array.isArray(body.errors) && body.errors.length > 0) {
      throw new Error(`GraphQL error: ${body.errors.map((e: any) => e?.message ?? String(e)).join('; ')}`);
    }
    if (body.data === undefined || body.data === null) {
      throw new Error('GraphQL error: response contained no data');
    }
    return body.data as T;
  }
}
