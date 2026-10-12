import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { UserSearchDto } from '../ServiceModels/v1/Profile/UserSearchDto';
import { ProfileService } from '../services/profile';

@Component({ selector: 'app-people-search', standalone: true, imports: [IonContent, CommonModule, RouterLink], templateUrl: './people-search.html', styleUrl: './people-search.css' })
export class PeopleSearch implements OnDestroy {
  query = '';
  people: UserSearchDto[] = [];
  loading = false;
  searched = false;
  error = '';
  private timer?: ReturnType<typeof setTimeout>;
  private requestVersion = 0;
  constructor(private readonly profiles: ProfileService, private readonly cdr: ChangeDetectorRef) { }
  ngOnDestroy(): void { if (this.timer) clearTimeout(this.timer); }
  avatar(person: UserSearchDto): string {
    return person.profilePictureUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(person.userName)}&background=ede7ff&color=6545c5`;
  }
  onQuery(value: string): void {
    this.query = value;
    this.error = '';
    if (this.timer) clearTimeout(this.timer);
    if (value.trim().length < 2) { this.people = []; this.loading = false; this.searched = false; return; }
    this.loading = true;
    this.timer = setTimeout(() => void this.search(), 300);
  }
  async search(): Promise<void> {
    const currentVersion = ++this.requestVersion;
    try {
      const results = await this.profiles.searchUsers(this.query);
      if (currentVersion === this.requestVersion) { this.people = results; this.searched = true; }
    } catch (error: any) {
        if (currentVersion === this.requestVersion) {
        this.error = error?.error?.message || (error?.status === 0
          ? 'The Blogsee API is unreachable. Check that the backend is running and accessible.'
          : error?.status === 401
            ? 'Sign in to search Blogsee writers.'
            : `People search failed (HTTP ${error?.status || 'unknown'}). Please try again.`);
      } } finally {
      if (currentVersion === this.requestVersion) { this.loading = false; this.cdr.detectChanges(); }
    }
  }
}
