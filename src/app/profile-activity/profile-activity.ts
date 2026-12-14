import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { UserActivityDto } from '../ServiceModels/v1/Profile/UserActivityDto';
import { ProfileService } from '../services/profile';

type ActivityFilter = 'all' | 'comment' | 'repost' | 'like' | 'save';

@Component({ selector: 'app-profile-activity', standalone: true, imports: [IonContent, CommonModule, RouterLink], templateUrl: './profile-activity.html', styleUrl: './profile-activity.css' })
export class ProfileActivity implements OnInit {
  activities: UserActivityDto[] = [];
  filter: ActivityFilter = 'all';
  loading = true;
  error = '';
  constructor(private readonly route: ActivatedRoute, private readonly profiles: ProfileService, private readonly cdr: ChangeDetectorRef) {}
  ngOnInit(): void {
    const requested = this.route.snapshot.queryParamMap.get('type') as ActivityFilter | null;
    if (requested && ['all', 'comment', 'repost', 'like', 'save'].includes(requested)) this.filter = requested;
    void this.load();
  }
  get filteredActivities(): UserActivityDto[] {
    return this.filter === 'all' ? this.activities : this.activities.filter((item) => this.kind(item) === this.filter);
  }
  get commentsCount(): number { return this.activities.filter((item) => this.kind(item) === 'comment').length; }
  get repostsCount(): number { return this.activities.filter((item) => this.kind(item) === 'repost').length; }
  kind(item: UserActivityDto): ActivityFilter | 'other' {
    const type = (item.activityType || '').toLocaleLowerCase();
    if (type.includes('comment')) return 'comment';
    if (type.includes('repost') || type.includes('re-post') || type.includes('share')) return 'repost';
    if (type.includes('like')) return 'like';
    if (type.includes('save') || type.includes('bookmark')) return 'save';
    return 'other';
  }
  icon(item: UserActivityDto): string {
    const kind = this.kind(item);
    return kind === 'comment' ? 'bi-chat-left-text' : kind === 'repost' ? 'bi-repeat' : kind === 'like' ? 'bi-heart-fill' : kind === 'save' ? 'bi-bookmark-fill' : 'bi-stars';
  }
  label(item: UserActivityDto): string {
    const kind = this.kind(item);
    return kind === 'other' ? (item.activityType || 'Activity') : `${kind[0].toUpperCase()}${kind.slice(1)}${kind === 'repost' ? 'ed' : kind === 'save' ? 'd' : 'ed'}`;
  }
  async load(): Promise<void> {
    this.loading = true;
    try { this.activities = await this.profiles.getActivity(); }
    catch (error: any) { this.error = this.profiles.getRequestErrorMessage(error, 'Your activity could not be loaded.'); }
    finally { this.loading = false; this.cdr.detectChanges(); }
  }
}
