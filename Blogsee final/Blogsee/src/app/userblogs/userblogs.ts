import { IonContent } from '@ionic/angular';
import {  Component,OnInit} from '@angular/core';
import { CommonModule} from '@angular/common';
import {  Router} from '@angular/router';
import {  BlogService} from '../services/blog';
import {  BlogListDto} from '../ServiceModels/v1/Blog/BlogListDto';
import {  BlogResponseDto} from '../ServiceModels/v1/Blog/BlogResponseDto';


interface UserBlog {
  blogId: number;
  title: string;
  category: string;
  wordCount: number;
  createdAt: string | null;
  status: 'draft' | 'published';
}


@Component({
  selector: 'app-user-blogs',
  standalone: true,

  imports: [
    IonContent,
    CommonModule
  ],

  templateUrl: './userblogs.html',
  styleUrls: ['./userblogs.css']
})


export class UserBlogs implements OnInit {

  // =====================================================
  // BLOG DATA
  // =====================================================

  blogs: UserBlog[] = [];

  draftBlogs: UserBlog[] = [];

  publishedBlogs: UserBlog[] = [];


  // =====================================================
  // FILTER
  // =====================================================

  selectedFilter:
    'all' |
    'draft' |
    'published' = 'all';


  // =====================================================
  // ERROR
  // =====================================================

  errorMessage = '';


  // =====================================================
  // CONSTRUCTOR
  // =====================================================

  constructor(
    private blogService: BlogService,
    private router: Router
  ) {}


  // =====================================================
  // INIT
  // =====================================================

  async ngOnInit(): Promise<void> {

    await this.loadUserBlogs();

  }


  // =====================================================
  // LOAD USER BLOGS
  // =====================================================

  async loadUserBlogs(): Promise<void> {

    this.errorMessage = '';


    try {

      // ---------------------------------------------------
      // LOAD EVERYTHING USING PROMISES
      // ---------------------------------------------------

      const [
        allBlogs,
        draftResponse,
        publishedResponse
      ] = await Promise.all([

        this.blogService.getUserBlogs(),

        this.blogService.getDraftBlogs().catch(error => {
          console.warn('Unable to load draft list:', error);
          return [];
        }),

        this.blogService.getPublishedBlogs()

      ]);


      console.log(
        'ALL BLOGS:',
        allBlogs
      );

      console.log(
        'DRAFT BLOGS:',
        draftResponse
      );

      console.log(
        'PUBLISHED BLOGS:',
        publishedResponse
      );


      // ===================================================
      // CREATE ID SETS
      // ===================================================

      const publishedIds =
        new Set<number>();


      // ---------------------------------------------------
      // PUBLISHED IDS
      // ---------------------------------------------------

      for (
        const blog of publishedResponse || []
      ) {

        const blogId =
          this.getBlogId(blog);

        if (blogId > 0) {

          publishedIds.add(
            blogId
          );

        }

      }

      // The publish request succeeds before this page is reopened, so keep
      // the confirmed client-side publish status while the list endpoints catch up.
      for (const blogId of this.blogService.getLocallyPublishedBlogIds()) {
        publishedIds.add(blogId);
      }

      // Some /Blogs responses include status even when /published is stale.
      for (const blog of allBlogs || []) {
        const blogId = this.getBlogId(blog);
        if (blogId > 0 && this.blogService.isBlogPublished(blog)) {
          publishedIds.add(blogId);
        }
      }

      // The draft endpoint can lag behind a successful publish. Trust explicit
      // status or publishedAt metadata in each record over its endpoint bucket.
      for (const blog of draftResponse || []) {
        const blogId = this.getBlogId(blog);
        if (blogId > 0 && this.blogService.isBlogPublished(blog)) {
          publishedIds.add(blogId);
        }
      }


      // ===================================================
      // BUILD ALL BLOGS
      // ===================================================

      const blogMap =
        new Map<number, UserBlog>();


      // ---------------------------------------------------
      // ADD /Blogs
      // ---------------------------------------------------

      for (
        const blog of allBlogs || []
      ) {

        const normalized =
          this.normalizeBlogFromAll(
            blog
          );

        if (publishedIds.has(normalized.blogId)) {
          normalized.status = 'published';
        }


        if (
          normalized.blogId > 0
        ) {

          blogMap.set(
            normalized.blogId,
            normalized
          );

        }

      }


      // ---------------------------------------------------
      // ADD DRAFT BLOGS
      // ---------------------------------------------------

      for (
        const blog of draftResponse || []
      ) {

        const normalized =
          this.normalizeBlog(
            blog,
            'draft'
          );


        if (
          normalized.blogId <= 0
        ) {

          continue;

        }


        // A published response or successful publish action wins over a stale
        // draft listing when the endpoints temporarily disagree.
        if (!publishedIds.has(normalized.blogId)) {
          blogMap.set(normalized.blogId, normalized);
        }

      }


      // ---------------------------------------------------
      // ADD PUBLISHED BLOGS
      // ---------------------------------------------------

      for (
        const blog of publishedResponse || []
      ) {

        const normalized =
          this.normalizeBlog(
            blog,
            'published'
          );


        if (
          normalized.blogId <= 0
        ) {

          continue;

        }


        blogMap.set(
          normalized.blogId,
          normalized
        );

      }


      // ===================================================
      // FINAL BLOG LIST
      // ===================================================

      this.blogs =
        Array.from(
          blogMap.values()
        );


      // ===================================================
      // CREATE DRAFT / PUBLISHED LISTS
      // ===================================================

      this.draftBlogs =
        [];

      this.publishedBlogs =
        [];


      for (
        const blog of this.blogs
      ) {

        if (
          blog.status === 'draft'
        ) {

          this.draftBlogs.push(
            blog
          );

        }
        else {

          this.publishedBlogs.push(
            blog
          );

        }

      }


      // ===================================================
      // SORT NEWEST FIRST
      // ===================================================

      this.blogs.sort(
        (
          a,
          b
        ) =>
          this.getTime(
            b.createdAt
          ) -
          this.getTime(
            a.createdAt
          )
      );


      this.draftBlogs.sort(
        (
          a,
          b
        ) =>
          this.getTime(
            b.createdAt
          ) -
          this.getTime(
            a.createdAt
          )
      );


      this.publishedBlogs.sort(
        (
          a,
          b
        ) =>
          this.getTime(
            b.createdAt
          ) -
          this.getTime(
            a.createdAt
          )
      );


      console.log(
        'FINAL ALL BLOGS:',
        this.blogs
      );

      console.log(
        'FINAL DRAFT BLOGS:',
        this.draftBlogs
      );

      console.log(
        'FINAL PUBLISHED BLOGS:',
        this.publishedBlogs
      );

    }
    catch (error) {

      console.error(
        'USER BLOGS LOAD ERROR:',
        error
      );

      this.errorMessage =
        'Unable to load your blogs.';

      this.blogs = [];
      this.draftBlogs = [];
      this.publishedBlogs = [];

    }

  }


  // =====================================================
  // NORMALIZE /Blogs RESPONSE
  // =====================================================

  private normalizeBlogFromAll(
    blog: BlogListDto
  ): UserBlog {

    return {

      blogId:
        this.getBlogId(
          blog
        ),

      title:
        this.getTitle(
          blog
        ),

      category:
        this.getCategory(
          blog
        ),

      wordCount:
        this.getWordCount(
          blog
        ),

      createdAt:
        this.getCreatedAt(
          blog
        ),

      status:
        this.blogService.isBlogPublished(blog) ? 'published' : 'draft'

    };

  }


  // =====================================================
  // NORMALIZE DRAFT / PUBLISHED RESPONSE
  // =====================================================

  private normalizeBlog(
    blog: BlogResponseDto,
    status:
      'draft' |
      'published'
  ): UserBlog {

    return {

      blogId:
        this.getBlogId(
          blog
        ),

      title:
        this.getTitle(
          blog
        ),

      category:
        this.getCategory(
          blog
        ),

      wordCount:
        this.getWordCount(
          blog
        ),

      createdAt:
        this.getCreatedAt(
          blog
        ),

      status:
        status

    };

  }


  // =====================================================
  // GET BLOG ID
  // =====================================================

  private getBlogId(
    blog: any
  ): number {

    return Number(
      blog?.blogId ??
      blog?.BlogId ??
      blog?.id ??
      blog?.Id ??
      0
    );

  }


  // =====================================================
  // GET TITLE
  // =====================================================

  private getTitle(
    blog: any
  ): string {

    return (
      blog?.title ??
      blog?.Title ??
      'Untitled Blog'
    );

  }


  // =====================================================
  // GET CATEGORY
  // =====================================================

  private getCategory(
    blog: any
  ): string {

    return (
      blog?.category ??
      blog?.Category ??
      blog?.categoryName ??
      blog?.CategoryName ??
      'General'
    );

  }


  // =====================================================
  // GET WORD COUNT
  // =====================================================

  private getWordCount(
    blog: any
  ): number {

    const apiWordCount =
      Number(
        blog?.wordCount ??
        blog?.WordCount ??
        0
      );


    if (
      apiWordCount > 0
    ) {

      return apiWordCount;

    }


    const content =
      blog?.content ??
      blog?.Content ??
      '';


    if (
      !content ||
      !content.trim()
    ) {

      return 0;

    }


    return content
      .trim()
      .split(/\s+/)
      .length;

  }


  // =====================================================
  // GET CREATED DATE
  // =====================================================

  private getCreatedAt(
    blog: any
  ): string | null {

    return (
      blog?.createdAt ??
      blog?.CreatedAt ??
      blog?.publishedAt ??
      blog?.PublishedAt ??
      null
    );

  }

  // =====================================================
  // GET TIME
  // =====================================================

  private getTime(
    date: string | null
  ): number {

    if (!date) {

      return 0;

    }


    const time =
      new Date(date).getTime();


    return Number.isNaN(time)
      ? 0
      : time;

  }


  // =====================================================
  // FILTER
  // =====================================================

  selectFilter(
    filter:
      'all' |
      'draft' |
      'published'
  ): void {

    this.selectedFilter =
      filter;

  }


  // =====================================================
  // GET FILTERED BLOGS
  // =====================================================

  getFilteredBlogs(): UserBlog[] {

    if (
      this.selectedFilter === 'draft'
    ) {

      return this.draftBlogs;

    }


    if (
      this.selectedFilter === 'published'
    ) {

      return this.publishedBlogs;

    }


    return this.blogs;

  }


  // =====================================================
  // COUNTS
  // =====================================================

  getDraftCount(): number {

    return this.draftBlogs.length;

  }


  getPublishedCount(): number {

    return this.publishedBlogs.length;

  }


  // =====================================================
  // CHECK PUBLISHED
  // =====================================================

  isPublished(
    blogId: number
  ): boolean {

    for (
      const blog of this.publishedBlogs
    ) {

      if (
        blog.blogId === blogId
      ) {

        return true;

      }

    }

    return false;

  }


  // =====================================================
  // STATUS LABEL
  // =====================================================

  getStatusLabel(
    blogId: number
  ): string {

    return this.isPublished(
      blogId
    )
      ? 'Published'
      : 'Draft';

  }


  // =====================================================
  // GET BLOG IMAGE
  // =====================================================

  getBlogImage(
    blogId: number
  ): string | null {

    return this.blogService.getBlogImage(
      blogId
    );

  }


  // =====================================================
  // OPEN BLOG
  // =====================================================

  openBlog(
    blogId: number
  ): void {

    console.log(
      'OPENING USER BLOG:',
      blogId
    );


    if (
      !blogId ||
      blogId <= 0
    ) {

      console.error(
        'INVALID BLOG ID:',
        blogId
      );

      return;

    }


    /*
     * Send the ID in three places:
     *
     * 1. route parameter
     * 2. query parameter
     * 3. navigation state
     *
     * CreatedBlog can therefore open the
     * correct blog regardless of route setup.
     */

    this.router.navigate(
      [
        '/createdblog',
        blogId
      ],
      {

        queryParams: {
          mode: 'view',
          blogId: blogId
        },

        state: {
          blogId: blogId
        }

      }
    );

  }


  // =====================================================
  // GO BACK
  // =====================================================

  goback(): void {

    this.router.navigate(
      ['/dashboard']
    );

  }

}
