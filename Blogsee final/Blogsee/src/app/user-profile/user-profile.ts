import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular/ion-content';
import { AuthService } from '../core/services/auth';
import { PublicUserBlogDto } from '../ServiceModels/v1/Profile/PublicUserBlogDto';
import { PublicUserProfileDto } from '../ServiceModels/v1/Profile/PublicUserProfileDto';
import { UserStatsDto } from '../ServiceModels/v1/Profile/UserStatsDto';
import { ProfileService } from '../services/profile';

@Component({
  selector: 'app-user-profile',
  standalone: true,
  templateUrl: './user-profile.html',
  imports: [IonContent, CommonModule, RouterLink],
  styleUrl: './user-profile.css'
})
export class UserProfile implements OnInit {
  profile: PublicUserProfileDto | null = null;
  blogs: PublicUserBlogDto[] = [];
  stats: UserStatsDto | null = null;
  userId: number | null = null;
  isOwnProfile = false;
  followingBusy = false;
  loading = true;
  error = '';
  searchBlog = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly profiles: ProfileService,
    private readonly authService: AuthService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const idParam = params.get('userId');
      void this.loadProfile(idParam);
    });
  }

  get displayName(): string {
    return this.profile?.userName || 'Blogsee writer';
  }

  get avatarUrl(): string {
    if (this.profile?.profilePictureUrl) return this.profile.profilePictureUrl;
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(this.displayName)}&background=ede7ff&color=6545c5`;
  }

  get filteredBlogs(): PublicUserBlogDto[] {
    const query = this.searchBlog.trim().toLocaleLowerCase();
    if (!query) return this.blogs;
    return this.blogs.filter((blog) =>
      `${blog.title} ${blog.content ?? ''}`.toLocaleLowerCase().includes(query)
    );
  }

  async toggleFollow(): Promise<void> {
    const profile = this.profile;
    if (!profile || this.followingBusy) return;
    if (!this.authService.requireAuthentication(`follow ${profile.userName}`)) return;

    this.followingBusy = true;
    this.error = '';
    try {
      const result = profile.isFollowing
        ? await this.profiles.unfollow(profile.userId)
        : await this.profiles.follow(profile.userId);
      profile.isFollowing = result?.isFollowing ?? !profile.isFollowing;
      if (this.stats) {
        this.stats.followersCount = Math.max(
          0,
          this.stats.followersCount + (profile.isFollowing ? 1 : -1)
        );
      }
    } catch (error) {
      this.error = this.profiles.getRequestErrorMessage(error, 'Could not update this follow. Please try again.');
    } finally {
      this.followingBusy = false;
      this.cdr.detectChanges();
    }
  }

  private async loadProfile(idParam: string | null): Promise<void> {
    this.loading = true;
    this.error = '';
    this.profile = null;
    this.blogs = [];
    this.stats = null;
    this.isOwnProfile = false;

    try {
      let requestedId: number;
      if (idParam) {
        requestedId = Number(idParam);
        if (!Number.isSafeInteger(requestedId) || requestedId <= 0) {
          throw new Error('This profile address is not valid.');
        }
      } else {
        const ownProfile = await this.profiles.getProfile();
        requestedId = Number(ownProfile.userId);
      }

      this.userId = requestedId;
      this.profile = await this.profiles.getPublicProfile(requestedId);
      const currentUserId = this.getCurrentUserId();
      this.isOwnProfile = !idParam || (currentUserId !== null && currentUserId === requestedId);

      const [blogsResult, statsResult] = await Promise.allSettled([
        this.profiles.getUserBlogs(requestedId),
        this.profiles.getStats(requestedId)
      ]);

      if (blogsResult.status === 'fulfilled') this.blogs = blogsResult.value;
      if (statsResult.status === 'fulfilled') this.stats = statsResult.value;
      if (blogsResult.status === 'rejected' && statsResult.status === 'rejected') {
        this.error = this.profiles.getRequestErrorMessage(
          blogsResult.reason,
          'The profile loaded, but its articles could not be loaded.'
        );
      }
    } catch (error) {
      this.error = error instanceof Error
        ? error.message
        : this.profiles.getRequestErrorMessage(error, 'Could not load this profile. Please try again.');
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  private getCurrentUserId(): number | null {
    try {
      const savedUser = JSON.parse(localStorage.getItem('user') || 'null');
      const user = savedUser?.data?.user ?? savedUser?.data?.User ?? savedUser?.data ??
        savedUser?.user ?? savedUser?.User ?? savedUser;
      const id = Number(user?.userId ?? user?.id ?? user?.UserId ?? 0);
      return Number.isSafeInteger(id) && id > 0 ? id : null;
    } catch {
      return null;
    }
  }
}
