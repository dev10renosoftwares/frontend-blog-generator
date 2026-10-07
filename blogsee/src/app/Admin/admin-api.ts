import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment.development';
import {
  AdminBlogDetailsDto, AdminBlogDto, AdminFeedbackDto, AdminIssueDto, AdminPaymentDto,
  AdminStatisticsDto, AdminUserDetailsDto, AdminUserDto, BlogDetailsDto, BlogListDto,
  DashboardStatsDto, PlanResponseDto, UpdatePlanRequestDto
} from './admin.model';

type JsonRecord = Record<string, unknown>;

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly url = `${environment.apiUrl}/Admin`;

  constructor(private readonly http: HttpClient) {}

  private getList<T>(path: string): Promise<T[]> {
    return firstValueFrom(this.http.get<unknown>(`${this.url}${path}`)).then(response => {
      const items = this.findArray<T>(response, this.listKeysFor(path));
      if (items === null) throw new Error(`The API response for ${path} did not contain a list.`);
      return items;
    });
  }

  private listKeysFor(path: string): string[] {
    if (path.includes('/users')) return ['users', 'Users'];
    if (path.includes('/blogs')) return ['blogs', 'Blogs', 'pendingBlogs', 'PendingBlogs'];
    if (path.includes('/payments')) return ['payments', 'Payments'];
    if (path.includes('/feedback')) return ['feedback', 'Feedback'];
    if (path.includes('/issues')) return ['issues', 'Issues'];
    if (path.includes('/plans')) return ['plans', 'Plans'];
    return [];
  }

  private getOne<T>(path: string): Promise<T> {
    return firstValueFrom(this.http.get<unknown>(`${this.url}${path}`))
      .then(response => this.unwrapObject<T>(response));
  }

  /** Handles direct arrays and common envelopes such as { data: [...] } or { result: { items: [...] } }. */
  private findArray<T>(
    value: unknown,
    preferredKeys: string[] = [],
    depth = 0,
    visited = new Set<object>()
  ): T[] | null {
    if (Array.isArray(value)) return value as T[];
    if (!value || typeof value !== 'object' || depth > 7 || visited.has(value)) return null;

    visited.add(value);
    const record = value as JsonRecord;
    const keys = [...preferredKeys, ...[
      'data', 'Data', 'items', 'Items', 'results', 'Results', 'value', 'Value',
      'users', 'Users', 'blogs', 'Blogs', 'payments', 'Payments',
      'feedback', 'Feedback', 'issues', 'Issues', 'plans', 'Plans',
      'records', 'Records', 'pendingBlogs', 'PendingBlogs'
    ]].filter((key, index, all) => all.indexOf(key) === index);

    let emptyArray: T[] | null = null;
    for (const key of keys) {
      if (!(key in record)) continue;
      const found = this.findArray<T>(record[key], preferredKeys, depth + 1, visited);
      if (found?.length) return found;
      if (found !== null) emptyArray = found;
    }
    for (const nested of Object.values(record)) {
      const found = this.findArray<T>(nested, preferredKeys, depth + 1, visited);
      if (found?.length) return found;
      if (found !== null) emptyArray = found;
    }
    return emptyArray;
  }

  /** Handles common envelopes such as { data: dto }, { result: dto }, or { user: dto }. */
  private unwrapObject<T>(value: unknown, depth = 0): T {
    if (!value || typeof value !== 'object' || Array.isArray(value) || depth > 7) {
      throw new Error('The API returned an empty or invalid object response.');
    }
    const record = value as JsonRecord;
    const keys = ['data', 'Data', 'result', 'Result', 'item', 'Item', 'user', 'User', 'blog', 'Blog', 'plan', 'Plan', 'statistics', 'Statistics', 'dashboard', 'Dashboard'];
    for (const key of keys) {
      const nested = record[key];
      if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
        return this.unwrapObject<T>(nested, depth + 1);
      }
    }
    return value as T;
  }

  getDashboard(): Promise<DashboardStatsDto> { return this.getOne('/dashboard'); }
  getStatistics(): Promise<AdminStatisticsDto> { return this.getOne('/statistics'); }
  getUsers(): Promise<AdminUserDto[]> { return this.getList('/users'); }
  getUser(id: number): Promise<AdminUserDetailsDto> { return this.getOne(`/users/${id}`); }
  getUserPayments(id: number): Promise<AdminPaymentDto[]> { return this.getList(`/users/${id}/payments`); }
  getUserPendingApprovalBlogs(id: number): Promise<BlogListDto[]> { return this.getList(`/users/${id}/blogs/pending-approval`); }
  getBlogs(): Promise<AdminBlogDto[]> { return this.getList('/blogs'); }
  getBlog(id: number): Promise<AdminBlogDetailsDto> { return this.getOne(`/blogs/${id}`); }
  deleteBlog(id: number): Promise<void> { return firstValueFrom(this.http.delete<void>(`${this.url}/blogs/${id}`)); }
  getPendingApprovalBlogs(): Promise<BlogListDto[]> { return this.getList('/blogs/pending-approval'); }
  getBlogApproval(id: number): Promise<BlogDetailsDto> { return this.getOne(`/blogs/${id}/approval`); }
  rejectBlog(id: number): Promise<void> { return firstValueFrom(this.http.put<void>(`${this.url}/blogs/${id}/reject`, null)); }
  getPayments(): Promise<AdminPaymentDto[]> { return this.getList('/payments'); }
  getFeedback(): Promise<AdminFeedbackDto[]> { return this.getList('/feedback'); }
  getIssues(): Promise<AdminIssueDto[]> { return this.getList('/issues'); }
  resolveIssue(id: number): Promise<void> { return firstValueFrom(this.http.put<void>(`${this.url}/issues/${id}/resolve`, null)); }
  getPlans(): Promise<PlanResponseDto[]> { return this.getList('/plans'); }
  updatePlan(id: number, body: UpdatePlanRequestDto): Promise<PlanResponseDto> {
    return firstValueFrom(this.http.put<unknown>(`${this.url}/plans/${id}`, body))
      .then(response => this.unwrapObject<PlanResponseDto>(response));
  }
  deletePlan(id: number): Promise<void> { return firstValueFrom(this.http.delete<void>(`${this.url}/plans/${id}`)); }
}
