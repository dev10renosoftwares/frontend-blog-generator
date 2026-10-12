import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { PublicUserProfileDto } from '../ServiceModels/v1/Profile/PublicUserProfileDto';
import { PublicUserBlogDto } from '../ServiceModels/v1/Profile/PublicUserBlogDto';
import { UserStatsDto } from '../ServiceModels/v1/Profile/UserStatsDto';
import { ProfileService } from '../services/profile';

@Component({
  selector: 'app-user-profile',
  standalone: true,
  imports: [IonContent, CommonModule, RouterLink],
  templateUrl: './user-profile.html',
  styleUrls: ['./user-profile.css']
})
export class UserProfile implements OnInit {
  userId = 0;
  currentUserId = 0;
  profile: PublicUserProfileDto | null = null;
  stats: UserStatsDto | null = null;
  blogs: PublicUserBlogDto[] = [];
  searchBlog = '';
  loading = true;
  followingBusy = false;
  error = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly profiles: ProfileService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const authUser = this.readAuthUser();
    this.currentUserId = Number(authUser?.userId ?? authUser?.id ?? authUser?.UserId ?? 0) || 0;
    this.userId = Number(this.route.snapshot.paramMap.get('userId')) || this.currentUserId;
    void this.loadProfile();
  }

  get isOwnProfile(): boolean { return this.userId > 0 && this.userId === this.currentUserId; }
  get displayName(): string { return this.profile?.userName || 'Blogsee member'; }
  get avatarUrl(): string {
    return this.profile?.profilePictureUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(this.displayName)}&background=ede7ff&color=6545c5`;
  }
  get filteredBlogs(): PublicUserBlogDto[] {
    const term = this.searchBlog.trim().toLocaleLowerCase();
    return term ? this.blogs.filter((blog) => `${blog.title} ${blog.content ?? ''}`.toLocaleLowerCase().includes(term)) : this.blogs;
  }

  async loadProfile(): Promise<void> {
    if (!this.userId) {
      this.loading = false;
      this.error = 'Sign in to view your profile, or open a profile from a user card.';
      return;
    }
    this.loading = true;
    this.error = '';
    try {
      const [profile, stats, blogs] = await Promise.all([
        this.profiles.getPublicProfile(this.userId),
        this.profiles.getStats(this.userId).catch(() => null),
        this.profiles.getUserBlogs(this.userId).catch(() => [])
      ]);
      this.profile = profile;
      this.stats = stats;
      this.blogs = blogs;
      if (!profile) this.error = 'This profile could not be found.';
    } catch (error: any) {
      this.error = this.profiles.getRequestErrorMessage(error, 'We could not load this profile. Please try again.');
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  async toggleFollow(): Promise<void> {
    if (!this.profile || this.followingBusy || this.isOwnProfile) return;
    this.followingBusy = true;
    try {
      if (this.profile.isFollowing) await this.profiles.unfollow(this.userId);
      else await this.profiles.follow(this.userId);
      this.profile = {
        ...this.profile,
        isFollowing: !this.profile.isFollowing,
        followersCount: Math.max(0, this.profile.followersCount + (this.profile.isFollowing ? -1 : 1))
      };
      if (this.stats) this.stats = { ...this.stats, followersCount: this.profile.followersCount };
    } catch (error: any) {
      this.error = this.profiles.getRequestErrorMessage(error, 'Your follow update could not be saved.');
    } finally {
      this.followingBusy = false;
      this.cdr.detectChanges();
    }
  }

  private readAuthUser(): any {
    try {
      const raw = JSON.parse(localStorage.getItem('user') || 'null');
      return raw?.data?.user ?? raw?.data?.User ?? raw?.data ?? raw?.user ?? raw?.User ?? raw;
    } catch { return null; }
  }
}
