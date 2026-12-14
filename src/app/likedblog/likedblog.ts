import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { IonContent } from '@ionic/angular/ion-content';
import { LikedBlogDto } from '../ServiceModels/v1/Profile/LikedBlogDto';
import { ProfileService } from '../services/profile';

@Component({
  selector: 'app-likedblog',
  standalone: true,
  imports: [IonContent, CommonModule, FormsModule, RouterLink],
  templateUrl: './likedblog.html',
  styleUrl: './likedblog.css'
})
export class Likedblog implements OnInit {
  blogs: LikedBlogDto[] = [];
  loading = true;
  error = '';
  searchText = '';

  constructor(
    private readonly profileService: ProfileService,
    private readonly cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    void this.load();
  }

  get filteredBlogs(): LikedBlogDto[] {
    const term = this.searchText.trim().toLocaleLowerCase();
    return term
      ? this.blogs.filter((blog) => `${blog.title} ${blog.content}`.toLocaleLowerCase().includes(term))
      : this.blogs;
  }

  async load(): Promise<void> {
    this.loading = true;
    this.error = '';
    try {
      this.blogs = await this.profileService.getLikedBlogs();
    } catch (error) {
      this.error = this.profileService.getRequestErrorMessage(error, 'Liked blogs could not be loaded.');
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }
}
