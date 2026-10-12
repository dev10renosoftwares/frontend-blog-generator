import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { LikedBlogDto } from '../ServiceModels/v1/Profile/LikedBlogDto';
import { ProfileService } from '../services/profile';

@Component({ selector: 'app-likedblog', standalone: true, imports: [IonContent, CommonModule, RouterLink], templateUrl: './likedblog.html', styleUrl: './likedblog.css' })
export class Likedblog implements OnInit {
  blogs: LikedBlogDto[] = [];
  loading = true;
  error = '';
  searchText = '';
  constructor(private readonly profiles: ProfileService, private readonly cdr: ChangeDetectorRef) {}
  ngOnInit(): void { void this.load(); }
  get filteredBlogs(): LikedBlogDto[] {
    const term = this.searchText.trim().toLocaleLowerCase();
    return term ? this.blogs.filter((blog) => `${blog.title} ${blog.content}`.toLocaleLowerCase().includes(term)) : this.blogs;
  }
  async load(): Promise<void> {
    this.loading = true;
    try { this.blogs = await this.profiles.getLikedBlogs(); }
    catch (error: any) { this.error = this.profiles.getRequestErrorMessage(error, 'Liked articles could not be loaded.'); }
    finally { this.loading = false; this.cdr.detectChanges(); }
  }
}
