import {
  Injectable
} from '@angular/core';

import {
  HttpClient
} from '@angular/common/http';
import { CommentDto } from '../ServiceModels/v1/BlogInteraction/CommentDto';
import { CreateCommentDto } from '../ServiceModels/v1/BlogInteraction/CreateCommentDto';
import { UpdateCommentDto } from '../ServiceModels/v1/BlogInteraction/UpdateCommentDto';
import { BlogLikeUserDto } from '../ServiceModels/v1/BlogInteraction/BlogLikeUserDto';


import {
  firstValueFrom
} from 'rxjs';

import {
  environment
} from '../../environments/environment.development';

import {
  GenerateBlogRequestDto
} from '../ServiceModels/v1/AIBlog/GenerateBlogRequestDto';

import {
  GenerateBlogResponseDto
} from '../ServiceModels/v1/AIBlog/GenerateBlogResponseDto';

import {
  GenerateImageRequestDto
} from '../ServiceModels/v1/AIBlog/GenerateImageRequestDto';

import {
  GenerateImageResponseDto
} from '../ServiceModels/v1/AIBlog/GenerateImageResponseDto';

import {
  GenerateTagsResponseDto
} from '../ServiceModels/v1/AIBlog/GenerateTagsResponseDto';

import {
  RewriteBlogRequestDto
} from '../ServiceModels/v1/AIBlog/RewriteBlogRequestDto';

import {
  CategoryResponseDto
} from '../ServiceModels/v1/Category/CategoryResponseDto';

import {
  BlogListDto
} from '../ServiceModels/v1/Blog/BlogListDto';

import {
  BlogResponseDto
} from '../ServiceModels/v1/Blog/BlogResponseDto';

import {
  FeedBlogDto
} from '../ServiceModels/v1/PublicFeed/FeedBlogDto';


@Injectable({
  providedIn: 'root'
})


export class BlogService {

  // ============================================================
  // API URLS
  // ============================================================

  private readonly blogBaseUrl =
    `${environment.apiUrl}/AIBlog`;

  private readonly blogDetailsBaseUrl =
    `${environment.apiUrl}/Blogs`;

  private readonly categoryBaseUrl =
    `${environment.apiUrl}/Category`;

  private readonly publicFeedBaseUrl =
    `${environment.apiUrl}/PublicFeed`;

// Inside BlogService:
private readonly interactionBaseUrl = `${environment.apiUrl}/BlogInteraction`;
  // ============================================================
  // GENERATED BLOG
  // ============================================================

  private generatedBlog:
    GenerateBlogResponseDto | null =
    null;


  // ============================================================
  // REGENERATION PROMPT
  // ============================================================

  private regenerationPrompt =
    '';


  // ============================================================
  // LOCAL STORAGE KEYS
  // ============================================================

  private readonly imageStoragePrefix =
    'blogsee_blog_image_';

  private readonly publishedStorageKey =
    'blogsee_published_blog_ids';

  private readonly contentStoragePrefix =
    'blogsee_blog_content_';

  private readonly wordCountStoragePrefix =
    'blogsee_blog_word_count_';


  // ============================================================
  // CONSTRUCTOR
  // ============================================================

  constructor(
    private http: HttpClient
  ) { }


  // ============================================================
  // COMMON RESPONSE ARRAY
  // ============================================================

  private getResponseArray(response: any ): any[] {
    let value = response;
    const visited = new Set<any>();

    while (value && typeof value === 'object' && !visited.has(value)) {
      if (Array.isArray(value)) {
        return value;
      }
      visited.add(value);

      const array =
        value.items ?? value.Items ??
        value.blogs ?? value.Blogs ??
        value.$values;
      if (Array.isArray(array)) {
        return array;
      }

      value = value.data ?? value.Data ?? value.result ?? value.Result;
    }

    return Array.isArray(value) ? value : [];
  }


  // ============================================================
  // COMMON RESPONSE OBJECT
  // ============================================================

  private getResponseData(
    response: any
  ): any {
    let value = response;
    const visited = new Set<any>();

    while (value && typeof value === 'object' && !Array.isArray(value) && !visited.has(value)) {
      visited.add(value);
      const blog = value.blog ?? value.Blog;
      if (blog && typeof blog === 'object') {
        value = { ...value, ...blog };
        delete value.blog;
        delete value.Blog;
        continue;
      }

      const nested = value.data ?? value.Data ?? value.result ?? value.Result;
      if (nested && typeof nested === 'object') {
        value = nested;
        continue;
      }
      break;
    }

    return value;
  }

async getBlogComments(blogId: number): Promise<CommentDto[]> {
  const response = await firstValueFrom(
    this.http.get<any>(`${this.interactionBaseUrl}/blogs/${blogId}/comments`)
  );
  return this.getResponseArray(response) as CommentDto[];
}

async getBlogLikeUsers(blogId: number): Promise<BlogLikeUserDto[]> {
  const response = await firstValueFrom(
    this.http.get<any>(`${this.interactionBaseUrl}/blogs/${blogId}/likes`)
  );
  return this.getResponseArray(response) as BlogLikeUserDto[];
}

likeBlog(blogId: number): Promise<any> {
  return firstValueFrom(
    this.http.post<any>(`${this.interactionBaseUrl}/blogs/${blogId}/like`, {})
  );
}

unlikeBlog(blogId: number): Promise<any> {
  return firstValueFrom(
    this.http.delete<any>(`${this.interactionBaseUrl}/blogs/${blogId}/like`)
  );
}

createBlogComment(blogId: number, request: CreateCommentDto): Promise<any> {
  return firstValueFrom(
    this.http.post<any>(
      `${this.interactionBaseUrl}/blogs/${blogId}/comments`,
      request
    )
  );
}

updateBlogComment(commentId: number, request: UpdateCommentDto): Promise<any> {
  return firstValueFrom(
    this.http.put<any>(`${this.interactionBaseUrl}/comments/${commentId}`, request)
  );
}

deleteBlogComment(commentId: number): Promise<any> {
  return firstValueFrom(
    this.http.delete<any>(`${this.interactionBaseUrl}/comments/${commentId}`)
  );
}

likeBlogComment(commentId: number): Promise<any> {
  return firstValueFrom(
    this.http.post<any>(`${this.interactionBaseUrl}/comments/${commentId}/like`, {})
  );
}

unlikeBlogComment(commentId: number): Promise<any> {
  return firstValueFrom(
    this.http.delete<any>(`${this.interactionBaseUrl}/comments/${commentId}/like`)
  );
}
  // ============================================================
  // MAP GENERATED BLOG RESPONSE
  // ============================================================

  private mapGeneratedBlogResponse(
    response: any,
    fallbackBlogId: number = 0
  ): GenerateBlogResponseDto {

    const data =
      this.getResponseData(
        response
      );


    const blogId =
      Number(
        data?.blogId ??
        data?.BlogId ??
        fallbackBlogId
      );


    const title =
      data?.title ??
      data?.Title ??
      '';


    const content =
      data?.content ??
      data?.Content ??
      '';


    const excerpt =
      data?.excerpt ??
      data?.Excerpt ??
      null;


    const creditsUsed =
      Number(
        data?.creditsUsed ??
        data?.CreditsUsed ??
        0
      );


    const remainingCredits =
      Number(
        data?.remainingCredits ??
        data?.RemainingCredits ??
        0
      );


    const blog:
      GenerateBlogResponseDto = {
      blogId,
      title,
      content,
      excerpt,
      creditsUsed,
      remainingCredits
    };
    return blog;
  }


  // ============================================================
  // WORD COUNT
  // ============================================================

  private calculateWordCount(
    content: string
  ): number {
    if (
      !content ||
      typeof content !== 'string'
    ) {
      return 0;
    }

    const cleanText =
      content
        .replace(
          /<[^>]*>/g,
          ' '
        )
        .replace(
          /\s+/g,
          ' '
        )
        .trim();
    if (
      !cleanText
    ) {
      return 0;
    }


    return cleanText
      .split(' ')
      .filter(
        word =>
          word.trim().length > 0
      )
      .length;
  }


  // ============================================================
  // SAVE GENERATED CONTENT LOCALLY
  // ============================================================

  private saveGeneratedBlogContent(
    blog: GenerateBlogResponseDto
  ): void {
    if (
      !blog ||
      !blog.blogId
    ) {
      return;
    }

    if (
      blog.content
    ) {
      localStorage.setItem(
        `${this.contentStoragePrefix}${blog.blogId}`,
        blog.content
      );
      const wordCount =
        this.calculateWordCount(
          blog.content
        );

      localStorage.setItem(
        `${this.wordCountStoragePrefix}${blog.blogId}`,
        String(wordCount)
      );

    }
  }


  // ============================================================
  // GET LOCAL BLOG CONTENT
  // ============================================================

  getLocalBlogContent(
    blogId: number
  ): string | null {
    if (
      !blogId
    ) {
      return null;
    }

    return localStorage.getItem(
      `${this.contentStoragePrefix}${blogId}`
    );
  }


  // ============================================================
  // GET LOCAL WORD COUNT
  // ============================================================

  getLocalBlogWordCount(
    blogId: number
  ): number {
    if (
      !blogId
    ) {
      return 0;

   }

    const value =
      localStorage.getItem(
        `${this.wordCountStoragePrefix}${blogId}`
      );
    if (
      !value
    ) {
      return 0;
    }


    return Number(value) || 0;
  }


  
  // PUBLIC FEED
  // GET /PublicFeed
    async getPublicFeed(): Promise<FeedBlogDto[]> {
    try {
      console.log(
        'GET PUBLIC FEED:',
        this.publicFeedBaseUrl
      );

      const response =
        await firstValueFrom(
          this.http.get<any>(
            this.publicFeedBaseUrl
          )
        );

     
      const data =
        this.getResponseArray(
          response
        );
      console.log(
        'PUBLIC FEED ARRAY:',
        data
      );


      return data as FeedBlogDto[];
    }

    catch (error) {

      console.error(
        'PUBLIC FEED ERROR:',
        error
      );

      throw error;

    }

  }

  /** Fetch the full, publicly readable version of a post by any author. */
  async getPublicBlogDetails(blogId: number): Promise<any> {
    const response = await firstValueFrom(
      this.http.get<any>(`${this.publicFeedBaseUrl}/${blogId}`)
    );
    const blog = this.getResponseData(response);
    this.restoreLocalBlogContent(blog);
    return blog;
  }


  // ============================================================
  // GET USER BLOGS
  // GET /Blogs
  // ============================================================

 async getUserBlogs(): Promise<BlogListDto[]> {
  console.log(
    'GET USER BLOGS:',
    this.blogDetailsBaseUrl
  );
  const response =
    await firstValueFrom(
      this.http.get<any>(
        this.blogDetailsBaseUrl
      )
    );
  console.log(
    'GET /Blogs RAW:',
    response
  );

  const data =
    this.getResponseArray(
      response
    );
  

  for (
    const blog of data
  ) {

    const blogId = Number(blog?.blogId ?? blog?.BlogId ?? blog?.id ?? blog?.Id ?? 0);
    if (blogId > 0) {

      const localWordCount =
        this.getLocalBlogWordCount(
          blogId
        );


      if (
        (!blog.wordCount ||
          blog.wordCount === 0) &&
        localWordCount > 0
      ) {

        blog.wordCount =
          localWordCount;
      }

      this.restoreLocalBlogContent(blog);
    }

  }

  return data as BlogListDto[];
}


  // ============================================================
  // GET DRAFT BLOGS
  // GET /Blogs/drafts
  // ============================================================

async getDraftBlogs(): Promise<BlogResponseDto[]> {
  console.log(
    'GET DRAFT BLOGS:',
    `${this.blogDetailsBaseUrl}/drafts`
  );


  const response =
    await firstValueFrom(
      this.http.get<any>(
        `${this.blogDetailsBaseUrl}/drafts`
      )
    );


  console.log(
    'GET /Blogs/drafts RAW:',
    response
  );


  const data =
    this.getResponseArray(
      response
    );


  console.log(
    'GET /Blogs/drafts ARRAY:',
    data
  );


  for (
    const blog of data
  ) {

    this.restoreLocalBlogContent(
      blog
    );

  }


  return data as BlogResponseDto[];

}

  async getPublishedBlogs(): Promise<BlogResponseDto[]> {
    try {
      console.log(
        'GET PUBLISHED BLOGS:',
        `${this.blogDetailsBaseUrl}/published`
      );
      const response =
        await firstValueFrom(
          this.http.get<any>(
            `${this.blogDetailsBaseUrl}/published`
          )
        );


      console.log(
        'GET /Blogs/published RAW:',
        response
      );


      const data =
        this.getResponseArray(
          response
        );

      // Restore local content when necessary
      for (
        const blog
        of data
      ) {

        this.restoreLocalBlogContent(
          blog
        );

      }


      return data as BlogResponseDto[];

    }

    catch (error) {

      console.error(
        'GET PUBLISHED BLOGS ERROR:',
        error
      );

      return [];

    }

  }


  // ============================================================
  // RESTORE LOCAL BLOG CONTENT
  // ============================================================

  private restoreLocalBlogContent(
    blog: any
  ): void {

    const blogId = Number(blog?.blogId ?? blog?.BlogId ?? blog?.id ?? blog?.Id ?? 0);
    if (
      !blog ||
      blogId <= 0
    ) {

      return;

    }


    const localContent =
      this.getLocalBlogContent(
        blogId
      );

    blog.content ??= blog.Content ?? '';
    blog.wordCount ??= blog.WordCount ?? 0;

    if (
      localContent &&
      (
        !blog.content ||
        typeof blog.content !== 'string' ||
        blog.content.trim() === ''
      )
    ) {

      blog.content =
        localContent;

    }


    if (
      !blog.wordCount ||
      blog.wordCount === 0
    ) {

      const localWordCount =
        this.getLocalBlogWordCount(
          blogId
        );


      if (
        localWordCount > 0
      ) {

        blog.wordCount =
          localWordCount;

      }
      else if (
        blog.content
      ) {

        blog.wordCount =
          this.calculateWordCount(
            blog.content
          );


        localStorage.setItem(
          `${this.wordCountStoragePrefix}${blogId}`,
          String(blog.wordCount)
        );

      }

    }
  }


  // ============================================================
  // GENERATE BLOG
  // ============================================================

  async generateBlog(
    blogData: GenerateBlogRequestDto
  ): Promise<GenerateBlogResponseDto> {
    try {
      const response =
        await firstValueFrom(
          this.http.post<any>(
            `${this.blogBaseUrl}/generate`,
            blogData
          )
        );


      console.log(
        'GENERATE BLOG RAW RESPONSE:',
        response
      );


      const blog =
        this.mapGeneratedBlogResponse(
          response
        );


      console.log(
        'GENERATED BLOG:',
        blog
      );


      this.generatedBlog =
        blog;


      this.saveGeneratedBlogContent(
        blog
      );


      return blog;

    }
    catch (error) {

      console.error(
        'GENERATE BLOG ERROR:',
        error
      );


      throw error;

    }
  }


  // ============================================================
  // GENERATE IMAGE
  // ============================================================

  async generateImage(
    blogId: number,
    request: GenerateImageRequestDto
  ): Promise<GenerateImageResponseDto> {

    try {

      const response =
        await firstValueFrom(
          this.http.post<GenerateImageResponseDto>(
            `${this.blogBaseUrl}/${blogId}/generate-image`,
            request
          )
        );


      return response;

    }
    catch (error) {

      console.error(
        'GENERATE IMAGE ERROR:',
        error
      );


      throw error;

    }
  }


  // ============================================================
  // GENERATE TAGS
  // ============================================================

  async generateTags(
    blogId: number
  ): Promise<GenerateTagsResponseDto> {

    try {

      const response =
        await firstValueFrom(
          this.http.post<GenerateTagsResponseDto>(
            `${this.blogBaseUrl}/${blogId}/generate-tags`,
            {}
          )
        );


      return response;

    }
    catch (error) {

      console.error(
        'GENERATE TAGS ERROR:',
        error
      );


      throw error;

    }
  }


  // ============================================================
  // REGENERATE BLOG
  // ============================================================

  async regenerateBlog(
    blogId: number,
    request: RewriteBlogRequestDto
  ): Promise<GenerateBlogResponseDto> {

    try {

      const response =
        await firstValueFrom(
          this.http.post<any>(
            `${this.blogBaseUrl}/${blogId}/regenerate`,
            request
          )
        );


      const blog =
        this.mapGeneratedBlogResponse(
          response,
          blogId
        );


      this.generatedBlog =
        blog;


      this.saveGeneratedBlogContent(
        blog
      );


      return blog;

    }
    catch (error) {

      console.error(
        'REGENERATE BLOG ERROR:',
        error
      );


      throw error;

    }
  }


  // ============================================================
  // SHORTEN BLOG
  // ============================================================

  async shortenBlog(
    blogId: number,
    request: RewriteBlogRequestDto
  ): Promise<GenerateBlogResponseDto> {

    try {

      const response =
        await firstValueFrom(
          this.http.post<any>(
            `${this.blogBaseUrl}/${blogId}/shorten`,
            request
          )
        );


      const blog =
        this.mapGeneratedBlogResponse(
          response,
          blogId
        );


      this.generatedBlog =
        blog;


      this.saveGeneratedBlogContent(
        blog
      );


      return blog;

    }
    catch (error) {

      console.error(
        'SHORTEN BLOG ERROR:',
        error
      );


      throw error;

    }
  }


  // ============================================================
  // EXPAND BLOG
  // ============================================================

  async expandBlog(
    blogId: number,
    request: RewriteBlogRequestDto
  ): Promise<GenerateBlogResponseDto> {

    try {

      const response =
        await firstValueFrom(
          this.http.post<any>(
            `${this.blogBaseUrl}/${blogId}/expand`,
            request
          )
        );


      const blog =
        this.mapGeneratedBlogResponse(
          response,
          blogId
        );


      this.generatedBlog =
        blog;


      this.saveGeneratedBlogContent(
        blog
      );


      return blog;

    }
    catch (error) {

      console.error(
        'EXPAND BLOG ERROR:',
        error
      );


      throw error;

    }
  }


  // ============================================================
  // PUBLISH BLOG
  // ============================================================

  async publishBlog(
    blogId: number
  ): Promise<any> {

    console.log(
      'PUBLISH BLOG:',
      blogId
    );


    try {

      const response =
        await firstValueFrom(
          this.http.post<any>(
            `${this.blogDetailsBaseUrl}/${blogId}/publish`,
            {}
          )
        );


      this.markBlogPublished(
        blogId
      );


      return response;

    }
    catch (error) {

      console.error(
        'PUBLISH BLOG ERROR:',
        error
      );


      throw error;

    }
  }


  // ============================================================
  // CATEGORIES
  // ============================================================


async getCategories(): Promise<CategoryResponseDto[]> {

  try {

    console.log(
      'GET CATEGORIES:',
      this.categoryBaseUrl
    );


    const response =
      await firstValueFrom(
        this.http.get<any>(
          this.categoryBaseUrl
        )
      );


    console.log(
      'CATEGORIES RAW RESPONSE:',
      response
    );


    const data =
      this.getResponseArray(
        response
      );


    return data as CategoryResponseDto[];

  }

  catch (error) {

    console.error(
      'GET CATEGORIES ERROR:',
      error
    );

    return [];

  }

}


  // ============================================================
  // GET BLOG DETAILS
  // GET /Blogs/{blogId}
  // ============================================================
async getBlogDetails(
  blogId: number
): Promise<any> {

  console.log(
    'GET BLOG DETAILS:',
    blogId
  );


  const response =
    await firstValueFrom(
      this.http.get<any>(
        `${this.blogDetailsBaseUrl}/${blogId}`
      )
    );


  console.log(
    'BLOG DETAILS RAW RESPONSE:',
    response
  );


  const blog =
    this.getResponseData(
      response
    );


  console.log(
    'BLOG DETAILS OBJECT:',
    blog
  );


  this.restoreLocalBlogContent(
    blog
  );


  if (
    blog &&
    (
      !blog.wordCount ||
      blog.wordCount === 0
    ) &&
    blog.content
  ) {

    blog.wordCount =
      this.calculateWordCount(
        blog.content
      );

  }


  return blog;

}

  // ============================================================
  // DELETE BLOG
  // ============================================================

  async deleteBlog(
    blogId: number
  ): Promise<any> {

    try {

      const response =
        await firstValueFrom(
          this.http.delete<any>(
            `${this.blogDetailsBaseUrl}/${blogId}`
          )
        );


      localStorage.removeItem(
        `${this.contentStoragePrefix}${blogId}`
      );


      localStorage.removeItem(
        `${this.wordCountStoragePrefix}${blogId}`
      );


      this.clearBlogImage(
        blogId
      );


      this.removeLocallyPublishedBlog(
        blogId
      );


      return response;

    }
    catch (error) {

      console.error(
        'DELETE BLOG ERROR:',
        error
      );


      throw error;

    }
  }


  // ============================================================
  // GENERATED BLOG
  // ============================================================

  setGeneratedBlog(
    response: GenerateBlogResponseDto
  ): void {

    this.generatedBlog =
      response;


    this.saveGeneratedBlogContent(
      response
    );
  }


  getGeneratedBlog():
    GenerateBlogResponseDto | null {

    return this.generatedBlog;

  }


  clearGeneratedBlog(): void {

    this.generatedBlog =
      null;

  }


  // ============================================================
  // PUBLISHED STATUS - LOCAL CACHE
  // ============================================================

  markBlogPublished(
    blogId: number
  ): void {

    const currentIds =
      this.getLocallyPublishedBlogIds();


    if (
      !currentIds.includes(
        blogId
      )
    ) {

      currentIds.push(
        blogId
      );

    }


    localStorage.setItem(
      this.publishedStorageKey,
      JSON.stringify(
        currentIds
      )
    );
  }


  getLocallyPublishedBlogIds():
    number[] {

    try {

      const value =
        localStorage.getItem(
          this.publishedStorageKey
        );


      if (
        !value
      ) {

        return [];

      }


      const ids =
        JSON.parse(
          value
        );


      if (
        !Array.isArray(ids)
      ) {

        return [];

      }


      return ids
        .map(
          (id: any) =>
            Number(id)
        )
        .filter(
          (id: number) =>
            id > 0
        );

    }
    catch (error) {

      console.error(
        'PUBLISHED ID CACHE ERROR:',
        error
      );


      return [];

    }
  }

  /** Recognize the status shapes returned by the blog list/detail APIs. */
  isBlogPublished(blog: any): boolean {
    if (!blog || typeof blog !== 'object') {
      return false;
    }

    const status =
      blog.status ?? blog.Status ?? blog.blogStatus ?? blog.BlogStatus;
    if (typeof status === 'number' && status === 2) {
      return true;
    }
    if (typeof status === 'string' && ['published', '2'].includes(status.trim().toLowerCase())) {
      return true;
    }
    if (blog.isPublished === true || blog.IsPublished === true || blog.published === true || blog.Published === true) {
      return true;
    }

    const publishedAt = blog.publishedAt ?? blog.PublishedAt;
    return typeof publishedAt === 'string' && publishedAt.trim().length > 0 && !Number.isNaN(Date.parse(publishedAt));
  }


  removeLocallyPublishedBlog(
    blogId: number
  ): void {

    const ids =
      this.getLocallyPublishedBlogIds();


    const remainingIds: number[] = [];


    for (
      const id of ids
    ) {

      if (
        id !== blogId
      ) {

        remainingIds.push(
          id
        );

      }

    }


    localStorage.setItem(
      this.publishedStorageKey,
      JSON.stringify(
        remainingIds
      )
    );
  }


  // ============================================================
  // BLOG IMAGE - SAVE
  // ============================================================

  saveBlogImage(
    blogId: number,
    imageUrl: string
  ): void {

    if (
      !blogId ||
      !imageUrl
    ) {

      return;

    }


    localStorage.setItem(
      `${this.imageStoragePrefix}${blogId}`,
      imageUrl
    );
  }


  // ============================================================
  // BLOG IMAGE - GET
  // ============================================================

  getBlogImage(
    blogId: number
  ): string | null {

    if (
      !blogId
    ) {

      return null;

    }


    return localStorage.getItem(
      `${this.imageStoragePrefix}${blogId}`
    );
  }


  // ============================================================
  // BLOG IMAGE - DELETE
  // ============================================================

  clearBlogImage(
    blogId: number
  ): void {

    if (
      !blogId
    ) {

      return;

    }


    localStorage.removeItem(
      `${this.imageStoragePrefix}${blogId}`
    );
  }


  // ============================================================
  // REGENERATION PROMPT
  // ============================================================

  setRegenerationPrompt(
    prompt: string
  ): void {

    this.regenerationPrompt =
      prompt;

  }


  getRegenerationPrompt():
    string {

    return this.regenerationPrompt;

  }


  clearRegenerationPrompt(): void {

    this.regenerationPrompt =
      '';

  }

}
