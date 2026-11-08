import { IonContent } from '@ionic/angular/ion-content';
import {
  Component,
  ChangeDetectorRef,
  OnInit
} from '@angular/core';

import {
  CommonModule
} from '@angular/common';

import {
  ActivatedRoute,
  Router
} from '@angular/router';

import {
  BlogService
} from '../services/blog';

import {
  GenerateBlogResponseDto
} from '../ServiceModels/v1/AIBlog/GenerateBlogResponseDto';

import {
  GenerateImageRequestDto
} from '../ServiceModels/v1/AIBlog/GenerateImageRequestDto';

import {
  RewriteBlogRequestDto
} from '../ServiceModels/v1/AIBlog/RewriteBlogRequestDto';

import {
  VersionType
} from '../Enums_TypeScript/VersionType';


@Component({
  selector: 'app-createdblog',
  standalone: true,
  imports: [
    IonContent,
    CommonModule
  ],
  templateUrl: './createdblog.html',
  styleUrl: './createdblog.css'
})


export class CreatedblogComponent
  implements OnInit {
  // ============================================================
  // BLOG DATA
  // ============================================================
  blog = {
    blogId: 0,
    title: 'Generated Blog',
    content: '',
    wordCount: 0,
    category: '',
    language: '',
    excerpt: ''
  };
  // ============================================================
  // CONTENT
  // ============================================================
  contentParagraphs: string[] = [];

  // VIEW / EDIT MODE
  isExistingBlogView = false;
  isEditMode = false;



  // VERSION
  currentVersion: VersionType =
    VersionType.Original;
  currentVersionLabel =
    'Original';


  // IMAGE
  // ============================================================
  imageUrl: string | null = null;
  isGeneratingImage = false;


  // TAGS
  tagsList: string[] = [];
  isGeneratingTags = false;


  // ============================================================
  // REWRITE STATES
  // ============================================================
 isRegenerating = false;
  isShortening = false;
  isExpanding = false;

  // ============================================================
  // DELETE
  // ============================================================
  isDeleting = false;


  // ============================================================
  // BLOG STATUS
  // ============================================================
  isDraft = true;
  isPublished = false;
  isPublishing = false;

  // ============================================================
  // LOADING
  // ============================================================

  isLoading = false;
  // ============================================================
  // MESSAGE
  // ============================================================
  actionMessage = '';


  // ============================================================
  // CONSTRUCTOR
  // ============================================================
  constructor(
    private blogService: BlogService,
    private route: ActivatedRoute,
    private router: Router,
    private changeDetector: ChangeDetectorRef
  ) { }


  async ngOnInit(): Promise<void> {
    const routeId =
      this.route.snapshot.paramMap.get('id') ??
      this.route.snapshot.paramMap.get('blogId');
    const isGeneratedRoute =
      this.route.snapshot.queryParamMap.get('mode') === 'generated';
    // ==========================================================
    // EXISTING BLOG OPENED FROM USER BLOGS
    // ==========================================================
    if (routeId && !isGeneratedRoute) {
      const blogId =
        Number(routeId);
      if (
        !blogId ||
        blogId <= 0
      ) {
        this.actionMessage =
          'Invalid blog ID.';
        return;
      }

     this.isExistingBlogView =
        true;

      this.isEditMode =
        false;

      console.log(
        'OPENING EXISTING BLOG:',
        blogId
      );

      await this.loadExistingBlog(
        blogId
      );
      return;
    }


    // ==========================================================
    // NEWLY GENERATED BLOG
    // ==========================================================

    this.isExistingBlogView =
      false;
    this.isEditMode =
      false;
    const response =
      this.blogService.getGeneratedBlog();

    console.log(
      'GENERATED BLOG RESPONSE:',
      response
    );
    if (
      !response ||
      (routeId && Number(response.blogId) !== Number(routeId))
    ) {
      if (routeId && isGeneratedRoute) {
        await this.loadGeneratedBlogFromServer(Number(routeId));
        return;
      }

      this.actionMessage =
        'No generated blog found. Please generate a blog first.';
      return;
    }
    this.loadGeneratedBlog(
      response
    );
  }


  private async loadGeneratedBlogFromServer(blogId: number): Promise<void> {
    try {
      const data: any = await this.blogService.getBlogDetails(blogId);
      if (!data) {
        throw new Error('Generated blog details were empty.');
      }

      const response: GenerateBlogResponseDto = {
        blogId: Number(data.blogId ?? data.BlogId ?? blogId),
        title: data.title ?? data.Title ?? 'Generated Blog',
        content: data.content ?? data.Content ?? this.blogService.getLocalBlogContent(blogId) ?? '',
        excerpt: data.excerpt ?? data.Excerpt ?? null,
        creditsUsed: Number(data.creditsUsed ?? data.CreditsUsed ?? 0),
        remainingCredits: Number(data.remainingCredits ?? data.RemainingCredits ?? 0)
      };

      this.blogService.setGeneratedBlog(response);
      this.loadGeneratedBlog(response);
      this.changeDetector.detectChanges();
    } catch (error) {
      console.error('GENERATED BLOG RESTORE ERROR:', error);
      this.actionMessage = 'Unable to load the generated blog.';
      this.changeDetector.detectChanges();
    }
  }


  // ============================================================
  // LOAD EXISTING BLOG
  // ============================================================

  private async loadExistingBlog(blogId: number): Promise<void> {
    this.isLoading =
      true;
    try {
      // --------------------------------------------------------
      // GET BLOG DETAILS
      // IMPORTANT:
      // getBlogDetails() is a Promise.
      // Do NOT use firstValueFrom().
      // --------------------------------------------------------
      const response =
        await this.blogService.getBlogDetails(
          blogId
        );

      console.log(
        'EXISTING BLOG DETAILS:',
        response
      );
      if (!response) {
        this.actionMessage =
          'Unable to load blog.';
        return;
      }


      // --------------------------------------------------------
      // NORMALIZE RESPONSE
      // --------------------------------------------------------
      const data: any =
        (response as any)?.data?.blog ??
        (response as any)?.data?.Blog ??
        (response as any)?.data ??
        (response as any)?.Data?.Blog ??
        (response as any)?.Data ??
        (response as any)?.blog ??
        (response as any)?.Blog ??
        response;
      if (!data) {
        this.actionMessage =
          'Unable to load blog.';
        return;
      }


      // --------------------------------------------------------
      // LOAD BLOG OBJECT
      // --------------------------------------------------------
      const finalBlogId =
        Number(
          data?.blogId ??
          data?.BlogId ??
          blogId
        );


      this.blog = {
        blogId:
          finalBlogId,
        title:
          data?.title ??
          data?.Title ??
          'Generated Blog',
        content:
          data?.content ??
          data?.Content ??
          '',
        wordCount:
          Number(
            data?.wordCount ??
            data?.WordCount ??
            0
          ),
        category:
          data?.categoryName ??
          data?.CategoryName ??
          data?.category ??
          data?.Category ??
          '',
        language:
          data?.language ??
          data?.Language ??
          '',
        excerpt:
          data?.excerpt ??
          data?.Excerpt ??
          ''
      };


      // --------------------------------------------------------
      // FIX WORD COUNT WHEN API RETURNS 0
      // --------------------------------------------------------

      if (
        !this.blog.wordCount &&
        this.blog.content
      ) {

        this.blog.wordCount =
          this.calculateWordCount(
            this.blog.content
          );

      }


      // --------------------------------------------------------
      // CHECK PUBLISHED STATUS
      //
      // getPublishedBlogs() is a Promise now.
      // --------------------------------------------------------

      const publishedBlogs =
        await this.blogService.getPublishedBlogs();


      let foundAsPublished =
        false;


      if (
        Array.isArray(
          publishedBlogs
        )
      ) {

        for (
          const publishedBlog
          of publishedBlogs
        ) {

          if (
            Number(
              publishedBlog.blogId ??
              (publishedBlog as any).BlogId ??
              (publishedBlog as any).id ??
              (publishedBlog as any).Id
            ) ===
            Number(
              this.blog.blogId
            )
          ) {

            foundAsPublished =
              true;

            break;

          }

        }

      }


      // --------------------------------------------------------
      // SET REAL STATUS
      // --------------------------------------------------------

      this.isPublished =
        foundAsPublished ||
        this.blogService.isBlogPublished(this.blog) ||
        this.blogService
          .getLocallyPublishedBlogIds()
          .includes(this.blog.blogId);


      this.isDraft =
        !this.isPublished;


      // --------------------------------------------------------
      // LOAD SAVED IMAGE
      // --------------------------------------------------------

      this.imageUrl =
        this.blogService.getBlogImage(
          this.blog.blogId
        );


      // --------------------------------------------------------
      // VERSION
      // --------------------------------------------------------

      this.setVersion(
        VersionType.Original
      );


      // --------------------------------------------------------
      // CONTENT PARAGRAPHS
      // --------------------------------------------------------

      this.updateContentParagraphs();


      this.actionMessage =
        '';


      console.log(
        'BLOG STATUS:',
        {
          blogId:
            this.blog.blogId,

          isPublished:
            this.isPublished,

          isDraft:
            this.isDraft
        }
      );


      console.log(
        'FINAL EXISTING BLOG:',
        this.blog
      );

    }

    catch (error) {

      console.error(
        'LOAD EXISTING BLOG ERROR:',
        error
      );


      this.actionMessage =
        'Unable to load the blog.';

    }

    finally {

      this.isLoading =
        false;

      this.changeDetector.detectChanges();

    }

  }


  // ============================================================
  // LOAD GENERATED BLOG
  // ============================================================

  private loadGeneratedBlog(
    response: GenerateBlogResponseDto
  ): void {

    if (!response) {

      return;

    }

    this.isExistingBlogView = false;
    this.isEditMode = false;


    this.blog = {

      blogId:
        response.blogId,

      title:
        response.title ||
        'Generated Blog',

      content:
        response.content ||
        '',

      wordCount:
        this.calculateWordCount(
          response.content
        ),

      category:
        this.blog.category,

      language:
        this.blog.language,

      excerpt:
        response.excerpt ??
        ''

    };


    this.updateContentParagraphs();


    this.setVersion(
      VersionType.Original
    );


    // ----------------------------------------------------------
    // A NEWLY GENERATED BLOG IS A DRAFT
    // ----------------------------------------------------------

    this.isDraft =
      true;

    this.isPublished =
      false;


    this.imageUrl =
      this.blogService.getBlogImage(
        this.blog.blogId
      );


    console.log(
      'GENERATED BLOG DISPLAYED:',
      this.blog
    );

  }


  // ============================================================
  // LOAD BLOG DETAILS
  // ============================================================

  private async loadBlogDetails(
    blogId: number
  ): Promise<void> {

    console.log(
      'LOADING BLOG DETAILS FOR ID:',
      blogId
    );


    this.isLoading =
      true;


    try {

      const response =
        await this.blogService.getBlogDetails(
          blogId
        );


      console.log(
        'BLOG DETAILS API RESPONSE:',
        response
      );


      if (!response) {

        console.error(
          'BLOG DETAILS RESPONSE IS EMPTY'
        );


        if (
          !this.blog.content ||
          !this.blog.content.trim()
        ) {

          this.showMessage(
            'Blog details were not found.'
          );

        }


        return;

      }


      const data: any =

        (response as any)?.data?.blog ??

        (response as any)?.data?.Blog ??

        (response as any)?.data ??

        (response as any)?.Data?.Blog ??

        (response as any)?.Data ??

        response;


      const backendContent =
        data?.content ??
        data?.Content ??
        '';


      const responseBlogId =
        Number(
          data?.blogId ??
          data?.BlogId ??
          0
        );


      const finalBlogId =
        responseBlogId > 0
          ? responseBlogId
          : blogId;


      let finalContent =
        backendContent;


      if (
        !finalContent ||
        !finalContent.trim()
      ) {

        finalContent =
          this.blog.content ||
          '';

      }


      const existingExcerpt =
        this.blog.excerpt ||
        '';


      this.blog = {

        blogId:
          finalBlogId,

        title:
          data?.title ??
          data?.Title ??
          this.blog.title ??
          'Generated Blog',

        content:
          finalContent,

        wordCount:
          Number(
            data?.wordCount ??
            data?.WordCount ??
            0
          ) > 0

            ? Number(
              data?.wordCount ??
              data?.WordCount
            )

            : this.calculateWordCount(
              finalContent
            ),

        category:
          data?.categoryName ??
          data?.CategoryName ??
          data?.category ??
          data?.Category ??
          this.blog.category ??
          '',

        language:
          data?.language ??
          data?.Language ??
          this.blog.language ??
          '',

        excerpt:
          data?.excerpt ??
          data?.Excerpt ??
          existingExcerpt

      };


      this.updateContentParagraphs();


      this.setVersion(
        VersionType.Original
      );


      this.imageUrl =
        this.blogService.getBlogImage(
          this.blog.blogId
        );


      console.log(
        'FINAL BLOG OBJECT:',
        this.blog
      );


      console.log(
        'FINAL BLOG CONTENT:',
        this.blog.content
      );


      console.log(
        'CONTENT PARAGRAPHS:',
        this.contentParagraphs
      );

    }

    catch (error: any) {

      console.error(
        'GET BLOG DETAILS ERROR:',
        error
      );


      if (
        this.blog.content &&
        this.blog.content.trim()
      ) {

        console.log(
          'Keeping existing blog content because backend request failed.'
        );

        return;

      }


      this.handleApiError(
        error,
        'Unable to load blog details.'
      );

    }

    finally {

      this.isLoading =
        false;

      this.changeDetector.detectChanges();

    }

  }


  // ============================================================
  // UPDATE CONTENT PARAGRAPHS
  // ============================================================

  private updateContentParagraphs(): void {

    if (
      !this.blog.content ||
      !this.blog.content.trim()
    ) {

      this.contentParagraphs = [];

      return;

    }


    this.contentParagraphs =

      this.blog.content

        .split(
          /\n\s*\n/
        )

        .map(
          paragraph =>
            paragraph.trim()
        )

        .filter(
          paragraph =>
            paragraph.length > 0
        );

  }


  // ============================================================
  // CALCULATE WORD COUNT
  // ============================================================

  private calculateWordCount(
    content: string
  ): number {

    if (
      !content ||
      !content.trim()
    ) {

      return 0;

    }


    return content

      .trim()

      .split(
        /\s+/
      )

      .filter(
        word =>
          word.length > 0
      )

      .length;

  }


  // ============================================================
  // GENERATE AI IMAGE
  // ============================================================

  async aiImage(): Promise<void> {

    if (
      this.isGeneratingImage
    ) {

      return;

    }


    if (
      !this.blog.blogId
    ) {

      this.showMessage(
        'Blog ID is missing. Cannot generate image.'
      );

      return;

    }


    this.isGeneratingImage =
      true;
    this.changeDetector.markForCheck();


    const request:
      GenerateImageRequestDto = {

      prompt:
        this.blog.title

    };


    try {

      const response =
        await this.blogService.generateImage(
          this.blog.blogId,
          request
        );


      console.log(
        'GENERATE IMAGE RESPONSE:',
        response
      );


      this.imageUrl =
        response?.imageUrl ??
        null;


      if (
        !this.imageUrl
      ) {

        this.showMessage(
          'The image API did not return an image URL.'
        );

        return;

      }


      this.blogService.saveBlogImage(
        this.blog.blogId,
        this.imageUrl
      );


      this.showMessage(
        'AI image generated successfully.'
      );

    }

    catch (error: any) {

      console.error(
        'GENERATE IMAGE ERROR:',
        error
      );


      this.handleApiError(
        error,
        'Unable to generate image.'
      );

    }

    finally {

      this.isGeneratingImage =
        false;
      this.changeDetector.markForCheck();

    }

  }


  // ============================================================
  // GENERATE TAGS
  // ============================================================

  async tags(): Promise<void> {

    if (
      this.isGeneratingTags
    ) {

      return;

    }


    if (
      !this.blog.blogId
    ) {

      this.showMessage(
        'Blog ID is missing. Cannot generate tags.'
      );

      return;

    }


    this.isGeneratingTags =
      true;
    this.changeDetector.markForCheck();


    try {

      const response =
        await this.blogService.generateTags(
          this.blog.blogId
        );


      console.log(
        'GENERATE TAGS RESPONSE:',
        response
      );


      this.tagsList =
        response?.tags ??
        [];


      this.showMessage(
        'SEO tags generated successfully.'
      );

    }

    catch (error: any) {

      console.error(
        'GENERATE TAGS ERROR:',
        error
      );


      this.handleApiError(
        error,
        'Unable to generate tags.'
      );

    }

    finally {

      this.isGeneratingTags =
        false;
      this.changeDetector.markForCheck();

    }

  }


  // ============================================================
  // SHORTEN BLOG
  // ============================================================

  async shortenBlog(): Promise<void> {

    if (
      !this.blog.blogId
    ) {

      this.showMessage(
        'Blog ID is missing.'
      );

      return;

    }


    const promptText =
      window.prompt(
        'Enter instructions for shortening the blog:',
        'Make the blog shorter and more concise.'
      );


    if (
      !promptText
    ) {

      return;

    }


    const request:
      RewriteBlogRequestDto = {

      instructions:
        promptText

    };


    this.isShortening =
      true;
    this.changeDetector.markForCheck();


    try {

      const response =
        await this.blogService.shortenBlog(
          this.blog.blogId,
          request
        );


      this.updateBlogAfterRewrite(
        response,
        VersionType.Shortened
      );

    }

    catch (error: any) {

      console.error(
        'SHORTEN BLOG ERROR:',
        error
      );


      this.handleApiError(
        error,
        'Unable to shorten the blog.'
      );

    }

    finally {

      this.isShortening =
        false;
      this.changeDetector.markForCheck();

    }

  }


  // ============================================================
  // EXPAND BLOG
  // ============================================================

  async expandBlog(): Promise<void> {

    if (
      !this.blog.blogId
    ) {

      this.showMessage(
        'Blog ID is missing.'
      );

      return;

    }


    const promptText =
      window.prompt(
        'Enter instructions for expanding the blog:',
        'Expand the blog with more useful details.'
      );


    if (
      !promptText
    ) {

      return;

    }


    const request:
      RewriteBlogRequestDto = {

      instructions:
        promptText

    };


    this.isExpanding =
      true;
    this.changeDetector.markForCheck();


    try {

      const response =
        await this.blogService.expandBlog(
          this.blog.blogId,
          request
        );


      this.updateBlogAfterRewrite(
        response,
        VersionType.Expanded
      );

    }

    catch (error: any) {

      console.error(
        'EXPAND BLOG ERROR:',
        error
      );


      this.handleApiError(
        error,
        'Unable to expand the blog.'
      );

    }

    finally {

      this.isExpanding =
        false;
      this.changeDetector.markForCheck();

    }

  }


  // ============================================================
  // REGENERATE BLOG
  // ============================================================

  async regenerateBlog(): Promise<void> {

    if (
      !this.blog.blogId
    ) {

      this.showMessage(
        'Blog ID is missing.'
      );

      return;

    }


    const promptText =
      window.prompt(
        'Enter instructions for regenerating the blog:',
        'Regenerate the blog with improved content.'
      );


    if (
      !promptText
    ) {

      return;

    }


    const request:
      RewriteBlogRequestDto = {

      instructions:
        promptText

    };


    this.isRegenerating =
      true;
    this.changeDetector.markForCheck();


    try {

      const response =
        await this.blogService.regenerateBlog(
          this.blog.blogId,
          request
        );


      this.updateBlogAfterRewrite(
        response,
        VersionType.Regenerated
      );

    }

    catch (error: any) {

      console.error(
        'REGENERATE BLOG ERROR:',
        error
      );


      this.handleApiError(
        error,
        'Unable to regenerate the blog.'
      );

    }

    finally {

      this.isRegenerating =
        false;
      this.changeDetector.markForCheck();

    }

  }


  // ============================================================
  // UPDATE BLOG AFTER REWRITE
  // ============================================================

  private updateBlogAfterRewrite(
    response: GenerateBlogResponseDto,
    version: VersionType
  ): void {

    if (
      !response ||
      !response.blogId
    ) {

      this.showMessage(
        'The server did not return a valid blog.'
      );

      return;

    }


    if (
      response.content &&
      response.content.trim()
    ) {

      this.blog = {

        blogId:
          response.blogId,

        title:
          response.title ||
          this.blog.title,

        content:
          response.content,

        wordCount:
          this.calculateWordCount(
            response.content
          ),

        category:
          this.blog.category,

        language:
          this.blog.language,

        excerpt:
          response.excerpt ??
          this.blog.excerpt

      };


      this.updateContentParagraphs();

    }


    this.setVersion(
      version
    );


    this.blogService.setGeneratedBlog(
      response
    );


    this.showMessage(
      'Blog updated successfully.'
    );


    if (
      !response.content ||
      !response.content.trim()
    ) {

      void this.loadBlogDetails(
        response.blogId
      );

    }

  }


  // ============================================================
  // VERSION
  // ============================================================

  setVersion(
    version: VersionType
  ): void {

    this.currentVersion =
      version;


    switch (version) {

      case VersionType.Original:

        this.currentVersionLabel =
          'Original';

        break;


      case VersionType.Edited:

        this.currentVersionLabel =
          'Edited';

        break;


      case VersionType.Rewritten:

        this.currentVersionLabel =
          'Rewritten';

        break;


      case VersionType.Regenerated:

        this.currentVersionLabel =
          'Regenerated';

        break;


      case VersionType.Expanded:

        this.currentVersionLabel =
          'Expanded';

        break;


      case VersionType.Shortened:

        this.currentVersionLabel =
          'Shortened';

        break;


      case VersionType.Translated:

        this.currentVersionLabel =
          'Translated';

        break;


      case VersionType.SEOOptimized:

        this.currentVersionLabel =
          'SEO Optimized';

        break;


      case VersionType.Summary:

        this.currentVersionLabel =
          'Summary';

        break;


      default:

        this.currentVersionLabel =
          'Original';

        break;

    }

  }


  // ============================================================
  // EDIT BLOG
  // ============================================================

  editBlog(): void {

    this.isExistingBlogView =
      true;

    this.isEditMode =
      true;

  }


  // ============================================================
  // DONE EDITING
  // ============================================================

  doneEditing(): void {

    this.isEditMode =
      false;

  }


  // ============================================================
  // DELETE BLOG
  // ============================================================

  async deleteBlog(): Promise<void> {

    if (
      !this.blog.blogId
    ) {

      return;

    }


    const confirmed =
      window.confirm(
        'Are you sure you want to delete this blog?'
      );


    if (
      !confirmed
    ) {

      return;

    }


    this.isDeleting =
      true;
    this.changeDetector.markForCheck();


    try {

      const response =
        await this.blogService.deleteBlog(
          this.blog.blogId
        );


      console.log(
        'DELETE BLOG RESPONSE:',
        response
      );


      this.blogService.clearBlogImage(
        this.blog.blogId
      );


      this.blogService.clearGeneratedBlog();


      this.showMessage(
        'Blog deleted successfully.'
      );


      await this.router.navigate([
        '/userblogs'
      ]);

    }

    catch (error: any) {

      console.error(
        'DELETE BLOG ERROR:',
        error
      );


      this.handleApiError(
        error,
        'Unable to delete the blog.'
      );

    }

    finally {

      this.isDeleting =
        false;
      this.changeDetector.markForCheck();

    }

  }


  // ============================================================
  // SAVE DRAFT
  // ============================================================

  saveDraft(): void {

    this.isDraft =
      true;


    this.isPublished =
      false;


    this.showMessage(
      'Blog saved as draft successfully.'
    );
    this.router.navigate(['/']);
  }


  // ============================================================
  // PUBLISH BLOG
  // ============================================================

  async publishBlog(): Promise<void> {

    if (this.isPublished || this.isPublishing) {

      return;

    }


    if (
      !this.blog.blogId
    ) {

      this.showMessage(
        'Blog ID is missing. Cannot publish blog.'
      );

      return;

    }


    const confirmed =
      window.confirm(
        'Are you sure you want to publish this blog?'
      );


    if (
      !confirmed
    ) {

      return;

    }

    this.isPublishing = true;
    this.changeDetector.markForCheck();

    try {

      const response =
        await this.blogService.publishBlog(
          this.blog.blogId
        );


      console.log(
        'PUBLISH RESPONSE:',
        response
      );


      this.isDraft =
        false;


      this.isPublished =
        true;


      this.blogService.markBlogPublished(
        this.blog.blogId
      );


      if (
        this.imageUrl
      ) {

        this.blogService.saveBlogImage(
          this.blog.blogId,
          this.imageUrl
        );

      }


      this.showMessage(
        'Blog published successfully.'
      );

    }

    catch (error: any) {

      console.error(
        'PUBLISH ERROR:',
        error
      );


      this.handleApiError(
        error,
        'Unable to publish the blog.'
      );

    } finally {

      this.isPublishing = false;
      this.changeDetector.markForCheck();

    }
    this.router.navigate(['/']);

  }


  // ============================================================
  // SHOW MESSAGE
  // ============================================================

  private showMessage(
    message: string
  ): void {

    this.actionMessage =
      message;
    this.changeDetector.markForCheck();


    setTimeout(() => {

      this.actionMessage =
        '';
      this.changeDetector.markForCheck();

    }, 3000);

  }


  // ============================================================
  // API ERROR
  // ============================================================

  private handleApiError(
    error: any,
    defaultMessage: string
  ): void {

    console.error(
      'API ERROR:',
      error
    );


    if (
      error?.status === 401
    ) {

      this.showMessage(
        'Your session is no longer valid. Please login again.'
      );

      return;

    }


    this.showMessage(

      error?.error?.message ??

      error?.error?.Message ??

      defaultMessage

    );

  }

}
