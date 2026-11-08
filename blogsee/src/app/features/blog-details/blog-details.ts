import { IonContent } from '@ionic/angular/ion-content';
import { CommonModule } from '@angular/common';
import {
Component,
ChangeDetectorRef,
ElementRef,
OnInit,
ViewChild
} from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { BlogService } from '../../services/blog';
import { AuthService } from '../../core/services/auth';

import { CommentDto } from '../../ServiceModels/v1/BlogInteraction/CommentDto';
import { CreateCommentDto } from '../../ServiceModels/v1/BlogInteraction/CreateCommentDto';
import { UpdateCommentDto } from '../../ServiceModels/v1/BlogInteraction/UpdateCommentDto';
import { BlogLikeUserDto } from '../../ServiceModels/v1/BlogInteraction/BlogLikeUserDto';

@Component({
selector: 'app-blog-details',
standalone: true,
imports: [
    IonContent,
CommonModule,
FormsModule
],
templateUrl: './blog-details.html',
styleUrl: './blog-details.css'
})
export class BlogDetails implements OnInit {

@ViewChild('commentTextArea')
commentTextArea!: ElementRef<HTMLTextAreaElement>;

/*
 * Blog object returned from the API.
 * Using any here prevents a mismatch between
 * FeedBlogDetailsDto and BlogDetailsDto while
 * we normalize the backend response.
 */
blog: any = null;

blogId: number = 0;

/*
 * Comments
 */
comments: CommentDto[] = [];
commentText: string = '';

feedBlogs: any[] = [];

editingCommentId: number | null = null;
editingCommentText: string = '';

/*
 * Likes
 */
likeUsers: BlogLikeUserDto[] = [];

/*
 * Interaction states
 */
isLiked: boolean = false;
isSaved: boolean = false;
isReposted: boolean = false;
isFollowingAuthor: boolean = false;

/*
 * Errors
 */
blogError: string = '';
commentError: string = '';
interactionError: string = '';


constructor(
    private router: Router,
    private route: ActivatedRoute,
    private blogService: BlogService,
    private authService: AuthService,
    private changeDetector: ChangeDetectorRef
) {}


// =========================================================
// PAGE INITIALIZATION
// =========================================================

async ngOnInit(): Promise<void> {

  try {

    const params =
      await firstValueFrom(
        this.route.paramMap
      );

    const id =
      params.get('id');

   

    if (!id) {

      this.blogError =
        'Blog ID was not found.';

      return;
    }

    const numericId =
      Number(id);

    if (
      isNaN(numericId) ||
      numericId <= 0
    ) {

      this.blogError =
        'Invalid blog ID.';

      return;
    }

    this.blogId =
      numericId;

    console.log(
      'BLOG DETAILS PAGE OPENED FOR BLOG:',
      this.blogId
    );

    await this.loadBlogDetails();

    this.loadComments();
    this.loadLikeUsers();
    this.loadInteractionStatus();

  } catch (error) {

    console.error(
      'BLOG DETAILS INITIALIZATION ERROR:',
      error
    );

    this.blogError =
      'Unable to load this blog. Please try again later.';
  }
}

// =========================================================
// LOAD BLOG DETAILS
// =========================================================

async loadBlogDetails(): Promise<void> {

  this.blogError = '';
  this.blog = null;

  console.log(
    'REQUESTING BLOG DETAILS FOR:',
    this.blogId
  );

  try {

    /*
     * Get the complete blog details directly
     * from /Blogs/{blogId}.
     */

    let response: any;
    try {
      // Read from the public endpoint first so another author's post is not
      // accidentally replaced by an authenticated user's private blog view.
      response = await this.blogService.getPublicBlogDetails(this.blogId);
    } catch (publicDetailsError) {
      response = await this.blogService.getBlogDetails(this.blogId);
    }

    console.log(
      'BLOG DETAILS RESPONSE:',
      response
    );

    if (
      !response ||
      typeof response !== 'object'
    ) {

      this.blogError =
        'Blog details were not found.';

      return;
    }

    const nestedBlog = response.blog ?? response.Blog ?? response;
    const data = nestedBlog === response
      ? response
      : { ...response, ...nestedBlog };

    const category = data.category ?? data.Category;
    const categoryId = Number(
      data.categoryId ?? data.CategoryId ?? data.categoryID ?? data.CategoryID ??
      data.blogCategoryId ?? data.BlogCategoryId ??
      category?.categoryId ?? category?.CategoryId ?? category?.id ?? category?.Id ??
      (typeof category === 'number' ? category :
        typeof category === 'string' && /^\d+$/.test(category) ? category : 0)
    ) || 0;
    const rawCategoryName =
      data.categoryName ?? data.CategoryName ??
      category?.name ?? category?.Name ?? category?.categoryName ?? category?.CategoryName ??
      (typeof category === 'string' && !/^\d+$/.test(category) ? category : null);
    const categoryRows = await this.blogService.getCategories();
    const categoryNameFromList = categoryRows.find((row: any) =>
      Number(row?.categoryId ?? row?.CategoryId ?? row?.categoryID ?? row?.CategoryID ?? row?.id ?? row?.Id) === categoryId
    );
    const matchedCategory: any = categoryNameFromList;
    const categoryName =
      (!rawCategoryName || String(rawCategoryName).trim().toLowerCase() === 'general')
        ? matchedCategory?.name ?? matchedCategory?.Name ?? matchedCategory?.categoryName ?? matchedCategory?.CategoryName ?? rawCategoryName ?? 'General'
        : String(rawCategoryName).trim();

    /*
     * Get author name.
     */

    const authorName =
      data.authorName ??
      data.AuthorName ??
      data.userName ??
      data.UserName ??
      data.username ??
      data.Username ??
      data.authorUsername ??
      data.AuthorUsername ??
      data.user?.userName ??
      data.user?.UserName ??
      data.user?.username ??
      data.user?.Username ??
      data.author?.userName ??
      data.author?.UserName ??
      data.author?.username ??
      data.author?.Username ??
      data.Author?.userName ??
      data.Author?.UserName ??
      data.Author?.username ??
      data.Author?.Username ??
      data.createdByUser?.userName ??
      data.createdByUser?.UserName ??
      data.createdByUser?.username ??
      data.createdByUser?.Username ??
      'User';

    /*
     * Get cover image.
     */

    let coverImageUrl =
      data.coverImageUrl ??
      data.CoverImageUrl ??
      data.imageUrl ??
      data.ImageUrl ??
      data.coverImage ??
      data.CoverImage ??
      data.generatedImageUrl ??
      data.GeneratedImageUrl ??
      null;

    /*
     * Support nested image object.
     */

    if (
      !coverImageUrl &&
      data.image &&
      typeof data.image === 'object'
    ) {

      coverImageUrl =
        data.image.url ??
        data.image.Url ??
        data.image.imageUrl ??
        data.image.ImageUrl ??
        null;
    }

    /*
     * If API doesn't provide an image,
     * check the locally saved image.
     */

    if (!coverImageUrl) {

      coverImageUrl =
        this.blogService.getBlogImage(
          this.blogId
        );
    }

    /*
     * Create the final blog object.
     */

    this.blog = {

      blogId:
        data.blogId ??
        data.BlogId ??
        this.blogId,

      title:
        data.title ??
        data.Title ??
        'Untitled Blog',

      content:
        data.content ??
        data.Content ??
        data.blogContent ??
        data.BlogContent ??
        '',

      excerpt:
        data.excerpt ??
        data.Excerpt ??
        '',

      slug:
        data.slug ??
        data.Slug ??
        '',

      coverImageUrl:
        coverImageUrl,

      userId:
        data.userId ??
        data.UserId ??
        data.user?.userId ??
        data.user?.UserId ??
        0,

      authorName:
        authorName,

      categoryId:
        categoryId,

      categoryName:
        categoryName,

      wordCount:
        data.wordCount ??
        data.WordCount ??
        0,

      publishedAt:
        data.publishedAt ??
        data.PublishedAt ??
        data.createdAt ??
        data.CreatedAt ??
        null,

      viewCount:
        data.viewCount ??
        data.ViewCount ??
        0,

      likeCount:
        data.likeCount ??
        data.LikeCount ??
        0,

      commentCount:
        data.commentCount ??
        data.CommentCount ??
        0,

      tags:
        data.tags ??
        data.Tags ??
        []

    };

    /*
     * If backend doesn't return content,
     * BlogService may have restored it from
     * localStorage already.
     */

    if (
      (!this.blog.content ||
        this.blog.content.trim() === '')
    ) {

      const localContent =
        this.blogService.getLocalBlogContent(
          this.blogId
        );

      if (localContent) {

        this.blog.content =
          localContent;
      }
    }

    /*
     * Restore word count if necessary.
     */

    if (
      (!this.blog.wordCount ||
        this.blog.wordCount === 0) &&
      this.blog.content
    ) {

      const localWordCount =
        this.blogService.getLocalBlogWordCount(
          this.blogId
        );

      if (localWordCount > 0) {

        this.blog.wordCount =
          localWordCount;
      }
    }

    // Explicitly refresh after the API and local-content fallback are complete.
    this.changeDetector.detectChanges();

    console.log(
      'FINAL BLOG DETAILS:',
      this.blog
    );

  } catch (error) {

    console.error(
      'BLOG DETAILS HTTP ERROR:',
      error
    );

    /*
     * If details API fails, try the PublicFeed.
     * This allows the page to still display
     * basic information when available.
     */

    try {

      const feedBlogs =
        await this.blogService.getPublicFeed();

      let feedBlog: any = null;

      for (const item of feedBlogs) {

        const itemId =
          item.blogId ??
          (item as any).BlogId;

        if (
          Number(itemId) ===
          Number(this.blogId)
        ) {

          feedBlog =
            item;

          break;
        }
      }

      if (feedBlog) {

        this.blog = {

          ...feedBlog,

          blogId:
            feedBlog.blogId ??
            feedBlog.BlogId ??
            this.blogId,

          title:
            feedBlog.title ??
            feedBlog.Title ??
            'Untitled Blog',

          content:
            feedBlog.content ??
            feedBlog.Content ??
            this.blogService.getLocalBlogContent(
              this.blogId
            ) ??
            '',

          excerpt:
            feedBlog.excerpt ??
            feedBlog.Excerpt ??
            '',

          authorName:
            feedBlog.authorName ??
            feedBlog.AuthorName ??
            feedBlog.userName ??
            feedBlog.UserName ??
            'User',

          coverImageUrl:
            feedBlog.coverImageUrl ??
            feedBlog.CoverImageUrl ??
            feedBlog.imageUrl ??
            feedBlog.ImageUrl ??
            this.blogService.getBlogImage(
              this.blogId
            ) ??
            null,

          categoryName:
            feedBlog.categoryName ??
            feedBlog.CategoryName ??
            feedBlog.category?.name ??
            feedBlog.category?.Name ??
            (typeof feedBlog.category === 'string' ? feedBlog.category : undefined) ??
            'General',

          categoryId:
            feedBlog.categoryId ??
            feedBlog.CategoryId ??
            feedBlog.category?.categoryId ??
            feedBlog.category?.CategoryId ??
            0,

          publishedAt:
            feedBlog.publishedAt ??
            feedBlog.PublishedAt ??
            feedBlog.createdAt ??
            feedBlog.CreatedAt ??
            null,

          wordCount:
            feedBlog.wordCount ??
            feedBlog.WordCount ??
            0,

          viewCount:
            feedBlog.viewCount ??
            feedBlog.ViewCount ??
            0,

          likeCount:
            feedBlog.likeCount ??
            feedBlog.LikeCount ??
            0,

          commentCount:
            feedBlog.commentCount ??
            feedBlog.CommentCount ??
            0,

          tags:
            feedBlog.tags ??
            feedBlog.Tags ??
            []
        };

        this.changeDetector.detectChanges();

        console.log(
          'BLOG LOADED FROM PUBLIC FEED:',
          this.blog
        );

        return;
      }

    } catch (fallbackError) {

      console.error(
        'PUBLIC FEED FALLBACK ERROR:',
        fallbackError
      );
    }

    this.blogError =
      'Unable to load this blog. Please try again later.';
    this.changeDetector.detectChanges();
  }
}


// =========================================================
// COMMENTS
// =========================================================

async loadComments(): Promise<void> {
    try {
        this.comments = await this.blogService.getBlogComments(this.blogId);
        this.commentError = '';
    } catch (error) {
        console.error('LOAD COMMENTS ERROR:', error);
        this.commentError = 'Comments could not be loaded. Please try again.';
    } finally {
        this.changeDetector.detectChanges();
    }
}


async loadLikeUsers(): Promise<void> {
    try {
        this.likeUsers = await this.blogService.getBlogLikeUsers(this.blogId);
        const rawUser = this.authService.getUser();
        const user = rawUser?.user ?? rawUser?.data?.user ?? rawUser?.data ?? rawUser;
        const currentUserId = Number(user?.userId ?? user?.UserId ?? user?.id ?? user?.Id ?? 0);
        const currentUsername = String(user?.userName ?? user?.UserName ?? user?.username ?? user?.Username ?? this.authService.getUsername()).toLocaleLowerCase();
        this.isLiked = this.likeUsers.some((likedUser) =>
            (currentUserId > 0 && Number(likedUser.userId) === currentUserId) ||
            (!!currentUsername && String(likedUser.userName ?? '').toLocaleLowerCase() === currentUsername)
        );
        if (this.blog) this.blog.likeCount = this.likeUsers.length;
    } catch (error) {
        console.error('LOAD BLOG LIKES ERROR:', error);
    } finally {
        this.changeDetector.detectChanges();
    }
}


loadInteractionStatus(): void {
    // The likes list is the source of truth for this user's like state.
}


// =========================================================
// LIKE BLOG
// =========================================================

async likeBlog(): Promise<void> {
    if (!this.authService.requireAuthentication('like this blog')) return;

    const wasLiked = this.isLiked;
    this.isLiked = !wasLiked;
    if (this.blog) this.blog.likeCount = Math.max(0, Number(this.blog.likeCount || 0) + (this.isLiked ? 1 : -1));
    this.interactionError = '';

    try {
        if (this.isLiked) await this.blogService.likeBlog(this.blogId);
        else await this.blogService.unlikeBlog(this.blogId);
    } catch (error) {
        this.isLiked = wasLiked;
        if (this.blog) this.blog.likeCount = Math.max(0, Number(this.blog.likeCount || 0) + (wasLiked ? 1 : -1));
        this.interactionError = 'Your like could not be saved. Please try again.';
        console.error('UPDATE BLOG LIKE ERROR:', error);
    }
}


// =========================================================
// SAVE BLOG
// =========================================================

saveBlog(): void {

    if (!this.authService.requireAuthentication('save this blog')) return;

    this.isSaved = !this.isSaved;


    console.log(
        this.isSaved
            ? 'BLOG SAVED:'
            : 'BLOG UNSAVED:',
        this.blogId
    );

}


// =========================================================
// REPOST BLOG
// =========================================================

repostBlog(): void {

    if (!this.authService.requireAuthentication('repost this blog')) return;

    this.isReposted = !this.isReposted;


    console.log(
        this.isReposted
            ? 'BLOG REPOSTED:'
            : 'BLOG UNREPOSTED:',
        this.blogId
    );

}


// =========================================================
// ADD COMMENT
// =========================================================

async addComment(): Promise<void> {

    if (!this.authService.requireAuthentication('comment on this blog')) return;

    const content =
        this.commentText.trim();


    if (!content) {
        return;
    }


    const request: CreateCommentDto = {
        content: content
    };


    this.commentError = '';
    try {
        await this.blogService.createBlogComment(this.blogId, request);
        this.commentText = '';
        await this.loadComments();
        if (this.blog) this.blog.commentCount = this.comments.length;
    } catch (error) {
        this.commentError = 'Your comment could not be saved. Please try again.';
        console.error('CREATE COMMENT ERROR:', error);
    }

}


// =========================================================
// EDIT COMMENT
// =========================================================

startEditComment(
    comment: CommentDto
): void {

    if (!this.authService.requireAuthentication('edit a comment')) return;

    this.editingCommentId =
        comment.commentId;

    this.editingCommentText =
        comment.content;

}


cancelEditComment(): void {

    this.editingCommentId = null;

    this.editingCommentText = '';

}


async updateComment(): Promise<void> {

    if (!this.authService.requireAuthentication('update your comment')) return;

    if (
        this.editingCommentId === null ||
        !this.editingCommentText.trim()
    ) {

        return;
    }


    const request: UpdateCommentDto = {
        content:
            this.editingCommentText.trim()
    };


    try {
        await this.blogService.updateBlogComment(this.editingCommentId, request);
        this.editingCommentId = null;
        this.editingCommentText = '';
        this.commentError = '';
        await this.loadComments();
    } catch (error) {
        this.commentError = 'Your comment could not be updated. Please try again.';
        console.error('UPDATE COMMENT ERROR:', error);
    }

}


async deleteComment(
    commentId: number
): Promise<void> {

    if (!this.authService.requireAuthentication('delete a comment')) return;
    try {
        await this.blogService.deleteBlogComment(commentId);
        await this.loadComments();
        if (this.blog) this.blog.commentCount = this.comments.length;
        this.commentError = '';
    } catch (error) {
        this.commentError = 'The comment could not be deleted. Please try again.';
        console.error('DELETE COMMENT ERROR:', error);
    }

}


async likeComment(
    comment: CommentDto
): Promise<void> {

    if (!this.authService.requireAuthentication('like this comment')) return;
    const wasLiked = comment.isLikedByCurrentUser;
    comment.isLikedByCurrentUser = !wasLiked;
    comment.likeCount = Math.max(0, Number(comment.likeCount || 0) + (comment.isLikedByCurrentUser ? 1 : -1));
    try {
        if (comment.isLikedByCurrentUser) await this.blogService.likeBlogComment(comment.commentId);
        else await this.blogService.unlikeBlogComment(comment.commentId);
    } catch (error) {
        comment.isLikedByCurrentUser = wasLiked;
        comment.likeCount = Math.max(0, Number(comment.likeCount || 0) + (wasLiked ? 1 : -1));
        this.commentError = 'Your comment reaction could not be saved. Please try again.';
        console.error('UPDATE COMMENT LIKE ERROR:', error);
    }

}


// =========================================================
// FOLLOW AUTHOR
// =========================================================

followAuthor(): void {

    if (!this.authService.requireAuthentication('follow this author')) return;

    if (!this.blog) {
        return;
    }


    this.isFollowingAuthor =
        !this.isFollowingAuthor;


    console.log(
        this.isFollowingAuthor
            ? 'FOLLOWING AUTHOR:'
            : 'UNFOLLOWED AUTHOR:',
        this.blog.userId
    );

}


// =========================================================
// COMMENT BOX
// =========================================================

focusCommentBox(): void {

    if (
        this.commentTextArea &&
        this.commentTextArea.nativeElement
    ) {

        this.commentTextArea
            .nativeElement
            .focus();

    }

}


// =========================================================
// NAVIGATION
// =========================================================

goBack(): void {

    this.router.navigate(['/']);

}


// =========================================================
// AUTHOR INITIAL
// =========================================================

getAuthorInitial(): string {

    if (
        !this.blog ||
        !this.blog.authorName
    ) {

        return '?';
    }


    return this.blog.authorName
        .charAt(0)
        .toUpperCase();

}


// =========================================================
// COMMENT INITIAL
// =========================================================

getCommentInitial(
    comment: CommentDto
): string {

    if (!comment.userName) {
        return '?';
    }


    return comment.userName
        .charAt(0)
        .toUpperCase();

}


// =========================================================
// READ TIME
// =========================================================

getReadTime(): number {

    if (
        !this.blog ||
        !this.blog.wordCount
    ) {

        return 1;
    }


    const minutes =
        Math.ceil(
            this.blog.wordCount / 200
        );


    return minutes > 0
        ? minutes
        : 1;

}


// =========================================================
// BLOG DATE
// =========================================================

formatDate(
    date: string | null
): string {

    if (!date) {
        return '';
    }


    const blogDate =
        new Date(date);


    if (
        isNaN(
            blogDate.getTime()
        )
    ) {

        return date;
    }


    return blogDate.toLocaleDateString(
        'en-US',
        {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        }
    );

}


// =========================================================
// COMMENT DATE
// =========================================================

formatCommentDate(
    date: string
): string {

    return this.formatDate(date);

}


// =========================================================
// TRACK COMMENTS
// =========================================================

trackComment(
    index: number,
    comment: CommentDto
): number {

    return comment.commentId;

}

}
