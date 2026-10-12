import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { BlogListDto } from '../../../../ServiceModels/v1/Blog/BlogListDto';
import { BlogResponseDto } from '../../../../ServiceModels/v1/Blog/BlogResponseDto';
import { CategoryResponseDto } from '../../../../ServiceModels/v1/Category/CategoryResponseDto';
import { FeedbackDto } from '../../../../ServiceModels/v1/Feedback/FeedbackDto';
import { FeedBlogDto } from '../../../../ServiceModels/v1/PublicFeed/FeedBlogDto';
import { AuthService } from '../../../../core/services/auth';
import { FeedbackService } from '../../../../core/services/feedback';
import { BlogService } from '../../../../services/blog';
import { SidebarComponent } from '../../../../shared/components/sidebar/sidebar';
import { ResponsiveService } from '../../../../core/services/responsive';

type RawRecord = Record<string, any>;

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, SidebarComponent, RouterLink],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css']
})
export class Dashboard implements OnInit {
  showWelcome = signal(false);
  blogs = signal<FeedBlogDto[]>([]);
  blogError = '';
  isLoadingBlogs = true;

  categories: CategoryResponseDto[] = [];
  categoryError = '';
  selectedCategoryId = signal<number | null>(null);

  searchText = '';
  feedbacks: FeedbackDto[] = [];
  private categoriesLoad: Promise<void> | null = null;
  private welcomeTimer: number | undefined;
  private currentScreenSize: 'desktop' | 'tablet' | 'mobile' = 'desktop';
  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private router: Router,
    private blogService: BlogService,
    private feedbackService: FeedbackService,
    private authService: AuthService,
    private responsive: ResponsiveService
  ) {}

  async ngOnInit(): Promise<void> {
    this.responsive.screenSize$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(size => {
        this.currentScreenSize = size;
        this.updateWelcome(size);
      });
    await this.loadRecentFeedback();
  }

  private updateWelcome(size: 'desktop' | 'tablet' | 'mobile'): void {
    if (size === 'desktop') {
      this.showWelcome.set(false);
      this.clearWelcomeTimer();
      return;
    }

    if (this.showWelcome()) return;

    this.showWelcome.set(true);
    this.welcomeTimer = window.setTimeout(() => this.dismissWelcome(), 2200);
  }

  private dismissWelcome(): void {
    this.showWelcome.set(false);
    this.clearWelcomeTimer();
  }

  private clearWelcomeTimer(): void {
    if (this.welcomeTimer !== undefined) {
      window.clearTimeout(this.welcomeTimer);
      this.welcomeTimer = undefined;
    }
  }

  // Ionic keeps routed pages alive when navigating away. Refresh the feed
  async ionViewWillEnter(): Promise<void> {
    // Ionic can keep routed pages alive. Start the splash again when the user
    // returns to the home feed, while other routes remain unaffected.
    this.updateWelcome(this.currentScreenSize);

    if (!this.categoriesLoad) {
      this.categoriesLoad = this.loadCategories().finally(() => {
        this.categoriesLoad = null;
      });
    }
    await this.categoriesLoad;
    await this.loadPublicFeed();
  }

  private value(record: RawRecord | null | undefined, ...keys: string[]): any {
    if (!record) return undefined;
    for (const key of keys) {
      if (record[key] !== undefined && record[key] !== null) return record[key];
    }
    return undefined;
  }

  private categoryDetails(source: RawRecord, fallback?: BlogListDto): { id: number; name: string } {
    const rawCategory = this.value(source, 'category', 'Category');
    const rawId = this.value(source, 'categoryId', 'CategoryId', 'categoryID', 'CategoryID', 'blogCategoryId', 'BlogCategoryId')
      ?? this.value(rawCategory, 'categoryId', 'CategoryId', 'id', 'Id')
      ?? (typeof rawCategory === 'number' || /^\d+$/.test(String(rawCategory ?? '')) ? rawCategory : undefined);
    const id = Number(rawId) || 0;
    const directName = this.value(source, 'categoryName', 'CategoryName', 'categoryTitle', 'CategoryTitle')
      ?? this.value(rawCategory, 'name', 'Name', 'categoryName', 'CategoryName')
      ?? (typeof rawCategory === 'string' && !/^\d+$/.test(rawCategory) ? rawCategory : undefined)
      ?? fallback?.category;
    const byId = this.categories.find(item => this.categoryId(item) === id);
    const byName = typeof directName === 'string'
      ? this.categories.find(item => item.name?.trim().toLowerCase() === directName.trim().toLowerCase())
      : undefined;
    return {
      id: id || this.categoryId(byName) || this.categoryId(byId),
      name: byId?.name || byName?.name || (typeof directName === 'string' && directName.trim()) || 'General'
    };
  }

  private categoryId(category: any): number {
    return Number(this.value(category, 'categoryId', 'CategoryId', 'categoryID', 'CategoryID', 'id', 'Id')) || 0;
  }

  private blogId(blog: any): number {
    return Number(this.value(blog, 'blogId', 'BlogId', 'id', 'Id')) || 0;
  }

  async loadCategories(): Promise<void> {
    try {
      const rows = await this.blogService.getCategories();
      this.categories = rows
        .map(row => ({
          ...row,
          categoryId: this.categoryId(row),
          name: this.value(row as RawRecord, 'name', 'Name', 'categoryName', 'CategoryName') || 'General'
        }))
        .filter(row => row.categoryId > 0);
      this.categoryError = '';
    } catch (error) {
      console.error('Unable to load categories:', error);
      this.categories = [];
      this.categoryError = 'Unable to load categories.';
    }
  }

  async loadPublicFeed(): Promise<void> {
    this.blogError = '';
    this.isLoadingBlogs = true;

    try {
      // This endpoint is public and returns published posts from every
      // author. Keep the public page independent of /Blogs endpoints because
      // those are authenticated and can fail (or trigger token refresh) for
      // visitors and expired sessions.
      const publicBlogs = await this.blogService.getPublicFeed();

      // The public feed is the source for every author's published posts.
      // Normalize API casing and category shapes before rendering or filtering.
      const blogsById = new Map<number, FeedBlogDto>();
      for (const raw of publicBlogs as RawRecord[]) {
        const blog = this.normalizeFeedBlog(raw);
        if (blog.blogId > 0) blogsById.set(blog.blogId, blog);
      }

      // Render the public posts first. When signed in, supplement them with
      // the current author's older published posts in case the public feed
      // endpoint has not indexed those posts yet. A private endpoint failure
      // must never remove or delay the public posts above.
      this.blogs.set([...blogsById.values()].sort((a, b) => this.compareRecent(a, b)));
      if (this.authService.getToken() || this.authService.getRefreshToken()) {
        const [ownPublished, ownBlogRows] = await Promise.all([
          this.blogService.getPublishedBlogs().catch(error => {
            console.warn('Unable to load this user’s published posts:', error);
            return [];
          }),
          this.blogService.getUserBlogs().catch(error => {
            console.warn('Unable to inspect this user’s blog statuses:', error);
            return [];
          })
        ]);

        for (const raw of ownPublished as RawRecord[]) {
          const id = this.blogId(raw);
          if (id > 0 && !blogsById.has(id)) {
            const blog = this.toFeedBlog(raw as unknown as BlogResponseDto);
            blogsById.set(id, blog);
          }
        }

        // The list endpoint can expose a published status/date before the
        // dedicated /Blogs/published endpoint catches up. Only merge records
        // explicitly marked published, or IDs confirmed by a successful
        // publish request, and only from this signed-in user's own list.
        const locallyPublishedIds = new Set(this.blogService.getLocallyPublishedBlogIds());
        for (const raw of ownBlogRows as RawRecord[]) {
          const id = this.blogId(raw);
          if (
            id > 0 &&
            !blogsById.has(id) &&
            (this.blogService.isBlogPublished(raw) || locallyPublishedIds.has(id))
          ) {
            blogsById.set(id, this.toFeedBlogFromSummary(raw as unknown as BlogListDto));
          }
        }

        this.blogs.set([...blogsById.values()].sort((a, b) => this.compareRecent(a, b)));
      }

      if (this.blogs().length === 0) this.blogError = 'No published blogs are available right now.';
    } catch (error) {
      console.error('Unable to load published blogs:', error);
      this.blogs.set([]);
      this.blogError = 'Published blogs could not be loaded. Please refresh and try again.';
    } finally {
      this.isLoadingBlogs = false;
    }
  }

  private normalizeFeedBlog(raw: RawRecord): FeedBlogDto {
    const category = this.categoryDetails(raw);
    const tags = this.value(raw, 'tags', 'Tags');
    const id = this.blogId(raw);
    return {
      blogId: id,
      title: this.value(raw, 'title', 'Title') || 'Untitled Blog',
      slug: this.value(raw, 'slug', 'Slug') || this.toSlug(this.value(raw, 'title', 'Title') || ''),
      excerpt: this.value(raw, 'excerpt', 'Excerpt') || this.makeExcerpt(this.value(raw, 'content', 'Content') || ''),
      coverImageUrl: this.value(raw, 'coverImageUrl', 'CoverImageUrl', 'imageUrl', 'ImageUrl') || this.blogService.getBlogImage(id),
      userId: Number(this.value(raw, 'userId', 'UserId', 'authorId', 'AuthorId')) || 0,
      authorName: this.value(raw, 'authorName', 'AuthorName', 'userName', 'UserName', 'username', 'Username') || 'User',
      categoryId: category.id,
      categoryName: category.name,
      wordCount: Number(this.value(raw, 'wordCount', 'WordCount')) || 0,
      publishedAt: this.value(raw, 'publishedAt', 'PublishedAt', 'createdAt', 'CreatedAt') || null,
      viewCount: Number(this.value(raw, 'viewCount', 'ViewCount')) || 0,
      likeCount: Number(this.value(raw, 'likeCount', 'LikeCount')) || 0,
      commentCount: Number(this.value(raw, 'commentCount', 'CommentCount')) || 0,
      tags: Array.isArray(tags) ? tags : []
    };
  }

  private toFeedBlog(blog: BlogResponseDto, summary?: BlogListDto): FeedBlogDto {
    const raw = blog as unknown as RawRecord;
    const category = this.categoryDetails(raw, summary);
    return {
      ...this.normalizeFeedBlog(raw),
      excerpt: this.value(raw, 'excerpt', 'Excerpt') || this.makeExcerpt(this.value(raw, 'content', 'Content') || ''),
      coverImageUrl: this.value(raw, 'coverImageUrl', 'CoverImageUrl') || this.blogService.getBlogImage(this.blogId(raw)),
      authorName: this.value(raw, 'authorName', 'AuthorName', 'userName', 'UserName') || this.authService.getUsername() || 'User',
      categoryId: category.id,
      categoryName: category.name,
      publishedAt: this.value(raw, 'publishedAt', 'PublishedAt') || this.value(raw, 'createdAt', 'CreatedAt') || null
    };
  }

  private toFeedBlogFromSummary(blog: BlogListDto): FeedBlogDto {
    const raw = blog as unknown as RawRecord;
    const category = this.categoryDetails(raw);
    const content = this.blogService.getLocalBlogContent(blog.blogId) || '';
    return {
      blogId: this.blogId(raw),
      title: this.value(raw, 'title', 'Title') || 'Untitled Blog',
      slug: this.toSlug(this.value(raw, 'title', 'Title') || ''),
      excerpt: this.makeExcerpt(content),
      coverImageUrl: this.blogService.getBlogImage(this.blogId(raw)),
      userId: 0,
      authorName: this.authService.getUsername() || 'User',
      categoryId: category.id,
      categoryName: category.name,
      wordCount: Number(this.value(raw, 'wordCount', 'WordCount')) || 0,
      publishedAt: this.value(raw, 'publishedAt', 'PublishedAt') || this.value(raw, 'createdAt', 'CreatedAt', 'updatedAt', 'UpdatedAt') || null,
      viewCount: 0,
      likeCount: 0,
      commentCount: 0,
      tags: []
    };
  }

  private makeExcerpt(content: string): string {
    const text = content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    return text.length > 220 ? `${text.slice(0, 217).trimEnd()}…` : text;
  }

  private toSlug(title: string): string {
    return title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  private compareRecent(first: FeedBlogDto, second: FeedBlogDto): number {
    const firstDate = first.publishedAt ? Date.parse(first.publishedAt) || 0 : 0;
    const secondDate = second.publishedAt ? Date.parse(second.publishedAt) || 0 : 0;
    return secondDate - firstDate || second.blogId - first.blogId;
  }

  async loadRecentFeedback(): Promise<void> {
    try {
      this.feedbacks = (await firstValueFrom(this.feedbackService.getPublicFeedback()))
        .filter(feedback => feedback.isPublic)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .slice(0, 5);
    } catch (error) {
      console.error('Unable to load public feedback:', error);
      this.feedbacks = [];
    }
  }

  selectCategory(categoryId: number | null): void {
    this.selectedCategoryId.set(categoryId);
  }

  get filteredBlogs(): FeedBlogDto[] {
    const query = this.searchText.trim().toLowerCase();
    return this.blogs().filter(blog => {
      const matchesCategory = this.selectedCategoryId() === null || blog.categoryId === this.selectedCategoryId();
      const matchesSearch = !query || blog.title.toLowerCase().includes(query) ||
        blog.excerpt.toLowerCase().includes(query) || blog.authorName.toLowerCase().includes(query) ||
        blog.categoryName.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }

  get trendingBlogs(): FeedBlogDto[] {
    return [...this.blogs()].sort((a, b) => this.compareRecent(a, b)).slice(0, 5);
  }

  readBlog(blogId: number): void {
    if (blogId > 0) this.router.navigate(['/blog-details', blogId]);
  }

  getAuthorInitial(authorName: string | null | undefined): string {
    return authorName?.trim().charAt(0).toUpperCase() || 'U';
  }

  getReadTime(wordCount: number): number {
    return Math.max(1, Math.ceil((wordCount || 0) / 200));
  }

  formatDate(date: string | null | undefined): string {
    if (!date) return '';
    const parsedDate = new Date(date);
    return Number.isNaN(parsedDate.getTime()) ? '' : parsedDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  onSearch(event: Event): void {
    this.searchText = (event.target as HTMLInputElement).value;
  }
}
