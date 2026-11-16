import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { FollowUserDto } from '../ServiceModels/v1/Profile/FollowUserDto';
import { ProfileService } from '../services/profile';

@Component({ selector: 'app-following', standalone: true, imports: [IonContent, CommonModule, RouterLink], templateUrl: './following.html', styleUrls: ['./following.css'] })
export class Following implements OnInit {
  following: FollowUserDto[] = [];
  searchText = '';
  loading = true;
  error = '';
  busyIds = new Set<number>();
  ownerId?: number;
  currentUserId = 0;

  constructor(private readonly route: ActivatedRoute, private readonly profiles: ProfileService, private readonly cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.ownerId = Number(this.route.snapshot.paramMap.get('userId')) || undefined;
    try {
      const raw = JSON.parse(localStorage.getItem('user') || 'null');
      const user = raw?.data?.user ?? raw?.data?.User ?? raw?.data ?? raw?.user ?? raw?.User ?? raw;
      this.currentUserId = Number(user?.userId ?? user?.id ?? user?.UserId ?? 0) || 0;
    } catch { this.currentUserId = 0; }
    void this.load();
  }

  get isOwnList(): boolean { return this.ownerId === undefined || this.ownerId === this.currentUserId; }

  get filteredFollowing(): FollowUserDto[] {
    const term = this.searchText.trim().toLocaleLowerCase();
    return term ? this.following.filter((person) => person.userName.toLocaleLowerCase().includes(term) || String(person.userId).includes(term)) : this.following;
  }

  avatar(person: FollowUserDto): string {
    return person.profilePictureUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(person.userName)}&background=ede7ff&color=6545c5`;
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = '';
    try { this.following = await this.profiles.getFollowing(this.ownerId); }
    catch (error: any) { this.error = this.profiles.getRequestErrorMessage(error, 'Following could not be loaded. Please try again.'); }
    finally { this.loading = false; this.cdr.detectChanges(); }
  }

  async unfollow(person: FollowUserDto): Promise<void> {
    if (this.busyIds.has(person.userId)) return;
    this.busyIds.add(person.userId);
    try {
      await this.profiles.unfollow(person.userId);
      this.following = this.following.filter((item) => item.userId !== person.userId);
    } catch (error: any) { this.error = this.profiles.getRequestErrorMessage(error, 'You could not unfollow this writer.'); }
    finally { this.busyIds.delete(person.userId); this.cdr.detectChanges(); }
  }
}
