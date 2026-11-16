import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { SavedBlogDto } from '../ServiceModels/v1/Profile/SavedBlogDto';
import { ProfileService } from '../services/profile';

@Component({ selector: 'app-saved-blogs', standalone: true, imports: [IonContent, CommonModule, RouterLink], templateUrl: './saved-blogs.html', styleUrl: './saved-blogs.css' })
export class SavedBlogs implements OnInit {
  blogs: SavedBlogDto[] = [];
  loading = true;
  error = '';
  searchText = '';
  constructor(private readonly profiles: ProfileService, private readonly cdr: ChangeDetectorRef) {}
  ngOnInit(): void { void this.load(); }
  get filteredBlogs(): SavedBlogDto[] {
    const term = this.searchText.trim().toLocaleLowerCase();
    return term ? this.blogs.filter((blog) => `${blog.title} ${blog.content}`.toLocaleLowerCase().includes(term)) : this.blogs;
  }
  async load(): Promise<void> {
    this.loading = true;
    try { this.blogs = await this.profiles.getSavedBlogs(); }
    catch (error: any) { this.error = this.profiles.getRequestErrorMessage(error, 'Saved articles could not be loaded.'); }
    finally { this.loading = false; this.cdr.detectChanges(); }
  }
}
