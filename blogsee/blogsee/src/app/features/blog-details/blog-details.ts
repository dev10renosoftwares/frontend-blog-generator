import { IonContent } from '@ionic/angular';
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

    // PublicFeed/{id} returns the complete article for any author. /Blogs/{id}
    // is owner-scoped and fails for other people's posts, so use it only as a
    // fallback for older deployments or the current user's own post.

    let response: any;
    try {
      response = await this.blogService.getPublicBlogDetails(this.blogId);
    } catch (publicDetailsError) {
      console.warn('Public blog details endpoint failed; trying the owner endpoint:', publicDetailsError);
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
    // A category lookup is only needed to improve the label. If that
    // secondary request fails, keep the already-loaded public blog body.
    const categoryRows = await this.blogService.getCategories().catch((error: unknown) => {
      console.warn('Unable to resolve blog category name:', error);
      return [];
    });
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

loadComments(): void {

    /*
     * Keep this method because your comments API
     * can be connected here.
     */
    console.log(
        'LOAD COMMENTS FOR BLOG:',
        this.blogId
    );

}


loadLikeUsers(): void {

    /*
     * Keep this method for your like-users API.
     */
    console.log(
        'LOAD LIKE USERS FOR BLOG:',
        this.blogId
    );

}


loadInteractionStatus(): void {

    /*
     * Keep this method for your interaction-status API.
     */
    console.log(
        'LOAD INTERACTION STATUS FOR BLOG:',
        this.blogId
    );

}


// =========================================================
// LIKE BLOG
// =========================================================

likeBlog(): void {

    this.isLiked = !this.isLiked;


    if (this.blog) {

        if (this.isLiked) {

            this.blog.likeCount =
                (this.blog.likeCount || 0) + 1;

        } else {

            this.blog.likeCount =
                Math.max(
                    0,
                    (this.blog.likeCount || 0) - 1
                );

        }

    }


    console.log(
        this.isLiked
            ? 'BLOG LIKED:'
            : 'BLOG UNLIKED:',
        this.blogId
    );

}


// =========================================================
// SAVE BLOG
// =========================================================

saveBlog(): void {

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

addComment(): void {

    const content =
        this.commentText.trim();


    if (!content) {
        return;
    }


    const request: CreateCommentDto = {
        content: content
    };


    console.log(
        'CREATE COMMENT REQUEST:',
        request
    );

}


// =========================================================
// EDIT COMMENT
// =========================================================

startEditComment(
    comment: CommentDto
): void {

    this.editingCommentId =
        comment.commentId;

    this.editingCommentText =
        comment.content;

}


cancelEditComment(): void {

    this.editingCommentId = null;

    this.editingCommentText = '';

}


updateComment(): void {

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


    console.log(
        'UPDATE COMMENT:',
        this.editingCommentId,
        request
    );

}


deleteComment(
    commentId: number
): void {

    console.log(
        'DELETE COMMENT:',
        commentId
    );

}


likeComment(
    comment: CommentDto
): void {

    console.log(
        'LIKE COMMENT:',
        comment.commentId
    );

}


// =========================================================
// FOLLOW AUTHOR
// =========================================================

followAuthor(): void {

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
