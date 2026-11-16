import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../environments/environment.development';
import { UserProfileDto } from '../ServiceModels/v1/Profile/UserProfileDto';
import { PublicUserProfileDto } from '../ServiceModels/v1/Profile/PublicUserProfileDto';
import { PublicUserBlogDto } from '../ServiceModels/v1/Profile/PublicUserBlogDto';
import { FollowUserDto } from '../ServiceModels/v1/Profile/FollowUserDto';
import { FollowActionResponseDto } from '../ServiceModels/v1/Profile/FollowActionResponseDto';
import { UserStatsDto } from '../ServiceModels/v1/Profile/UserStatsDto';
import { SavedBlogDto } from '../ServiceModels/v1/Profile/SavedBlogDto';
import { LikedBlogDto } from '../ServiceModels/v1/Profile/LikedBlogDto';
import { UserActivityDto } from '../ServiceModels/v1/Profile/UserActivityDto';
import { UserSearchDto } from '../ServiceModels/v1/Profile/UserSearchDto';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly apiUrl = `${environment.apiUrl}/Profile`;

  constructor(private readonly http: HttpClient) {}

  /** Legacy account-settings endpoint. Existing account screens still use this call. */
  getProfile(): Promise<UserProfileDto> {
    return firstValueFrom(this.http.get<UserProfileDto>(this.apiUrl))
      .then((response) => this.dataFromResponse<UserProfileDto>(response));
  }

  getPublicProfile(userId: number): Promise<PublicUserProfileDto> {
    return firstValueFrom(this.http.get<PublicUserProfileDto>(`${this.apiUrl}/${userId}`))
      .then((response) => this.dataFromResponse<PublicUserProfileDto>(response));
  }

  getUserBlogs(userId: number): Promise<PublicUserBlogDto[]> {
    return firstValueFrom(this.http.get<PublicUserBlogDto[]>(`${this.apiUrl}/${userId}/blogs`))
      .then((response) => this.arrayFromResponse<PublicUserBlogDto>(response));
  }

  follow(userId: number): Promise<FollowActionResponseDto | null> {
    return firstValueFrom(this.http.post<FollowActionResponseDto | null>(`${this.apiUrl}/${userId}/follow`, {}));
  }

  unfollow(userId: number): Promise<FollowActionResponseDto | null> {
    return firstValueFrom(this.http.delete<FollowActionResponseDto | null>(`${this.apiUrl}/${userId}/follow`));
  }

  getFollowers(userId?: number): Promise<FollowUserDto[]> {
    const path = userId === undefined ? `${this.apiUrl}/followers` : `${this.apiUrl}/${userId}/followers`;
    return firstValueFrom(this.http.get<FollowUserDto[]>(path))
      .then((response) => this.arrayFromResponse<FollowUserDto>(response));
  }

  getFollowing(userId?: number): Promise<FollowUserDto[]> {
    const path = userId === undefined ? `${this.apiUrl}/following` : `${this.apiUrl}/${userId}/following`;
    return firstValueFrom(this.http.get<FollowUserDto[]>(path))
      .then((response) => this.arrayFromResponse<FollowUserDto>(response));
  }

  getSavedBlogs(): Promise<SavedBlogDto[]> {
    return firstValueFrom(this.http.get<SavedBlogDto[]>(`${this.apiUrl}/saved-blogs`))
      .then((response) => this.arrayFromResponse<SavedBlogDto>(response));
  }

  getLikedBlogs(): Promise<LikedBlogDto[]> {
    return firstValueFrom(this.http.get<LikedBlogDto[]>(`${this.apiUrl}/liked-blogs`))
      .then((response) => this.arrayFromResponse<LikedBlogDto>(response));
  }

  getStats(userId: number): Promise<UserStatsDto> {
    return firstValueFrom(this.http.get<UserStatsDto>(`${this.apiUrl}/${userId}/stats`))
      .then((response) => this.dataFromResponse<UserStatsDto>(response));
  }

  getActivity(): Promise<UserActivityDto[]> {
    return firstValueFrom(this.http.get<UserActivityDto[]>(`${this.apiUrl}/activity`))
      .then((response) => this.arrayFromResponse<UserActivityDto>(response));
  }

  searchUsers(query: string): Promise<UserSearchDto[]> {
    const params = new HttpParams().set('searchTerm', query.trim());
    return firstValueFrom(this.http.get<UserSearchDto[]>(`${this.apiUrl}/search`, { params }))
      .then((response) => this.arrayFromResponse<UserSearchDto>(response));
  }

  getRequestErrorMessage(error: any, fallback: string): string {
    if (error?.status === 0) return 'The Blogsee API could not be reached. Check that the backend is running.';
    if (error?.status === 401) return 'Your session has expired. Sign out and sign in again.';
    if (error?.status === 403) return 'The API denied this request (403). Sign out and sign in again; if it continues, the backend must grant your account access to profile activity.';
    return error?.error?.message || fallback;
  }

  /** The APIs may return DTOs directly or inside the standard { data } envelope. */
  private arrayFromResponse<T>(response: unknown): T[] {
    const value = this.unwrap(response);
    return Array.isArray(value) ? value as T[] : [];
  }

  private dataFromResponse<T>(response: unknown): T {
    return this.unwrap(response) as T;
  }

  private unwrap(response: unknown): unknown {
    if (response && typeof response === 'object' && 'data' in response) {
      return (response as { data: unknown }).data;
    }
    return response;
  }
}

/** Kept for code that imports the earlier local profile model. */
export interface UserProfileResponse {
  userId: number;
  userName: string;
  email: string;
  profilePictureUrl: string | null;
  availableCredits: number;
  role: string;
  createdAt: string;
}

export interface UserProfileApiResponse {
  success: boolean;
  message: string;
  data: UserProfileResponse;
  errors: unknown;
}
