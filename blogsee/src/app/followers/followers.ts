import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { FollowUserDto } from '../ServiceModels/v1/Profile/FollowUserDto';
import { ProfileService } from '../services/profile';

@Component({ selector: 'app-followers', standalone: true, imports: [IonContent, CommonModule, RouterLink], templateUrl: './followers.html', styleUrls: ['./followers.css'] })
export class Followers implements OnInit {
  followers: FollowUserDto[] = [];
  followingIds = new Set<number>();
  searchText = '';
  loading = true;
  error = '';
  busyIds = new Set<number>();
  ownerId?: number;

  constructor(private readonly route: ActivatedRoute, private readonly profiles: ProfileService, private readonly cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.ownerId = Number(this.route.snapshot.paramMap.get('userId')) || undefined;
    void this.load();
  }

  get filteredFollowers(): FollowUserDto[] {
    const term = this.searchText.trim().toLocaleLowerCase();
    return term ? this.followers.filter((person) => person.userName.toLocaleLowerCase().includes(term) || String(person.userId).includes(term)) : this.followers;
  }

  avatar(person: FollowUserDto): string {
    return person.profilePictureUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(person.userName)}&background=ede7ff&color=6545c5`;
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = '';
    try {
      const [people, following] = await Promise.all([
        this.profiles.getFollowers(this.ownerId),
        this.profiles.getFollowing().catch(() => [])
      ]);
      this.followers = people;
      this.followingIds = new Set(following.map((person) => person.userId));
    } catch (error: any) {
      this.error = this.profiles.getRequestErrorMessage(error, 'Followers could not be loaded. Please try again.');
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  async toggleFollow(person: FollowUserDto): Promise<void> {
    if (this.busyIds.has(person.userId)) return;
    this.busyIds.add(person.userId);
    try {
      if (this.followingIds.has(person.userId)) {
        await this.profiles.unfollow(person.userId);
        this.followingIds.delete(person.userId);
      } else {
        await this.profiles.follow(person.userId);
        this.followingIds.add(person.userId);
      }
    } catch (error: any) {
      this.error = this.profiles.getRequestErrorMessage(error, 'Your follow update could not be saved.');
    } finally {
      this.busyIds.delete(person.userId);
      this.cdr.detectChanges();
    }
  }
}
