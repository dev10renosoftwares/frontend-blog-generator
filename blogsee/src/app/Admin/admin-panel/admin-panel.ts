import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { AdminApiService } from '../admin-api';
import {
  AdminBlogDetailsDto,
  AdminBlogDto,
  AdminFeedbackDto,
  AdminIssueDto,
  AdminPaymentDto,
  AdminStatisticsDto,
  AdminUserDetailsDto,
  AdminUserDto,
  BlogDetailsDto,
  BlogListDto,
  DashboardStatsDto,
  PlanResponseDto,
  UpdatePlanRequestDto} from '../admin.model';
type AdminSection =
  | 'overview'
  | 'users'
  | 'blogs'
  | 'approvals'
  | 'payments'
  | 'feedback'
  | 'issues'
  | 'plans';

@Component({
  selector: 'app-admin-panel',
  standalone: true,
  imports: [ CommonModule, FormsModule, RouterLink, IonContent],
  templateUrl: './admin-panel.html',
  styleUrl: './admin-panel.css'
})
export class AdminPanelComponent implements OnInit {
  @ViewChild('blogDetailPanel') private blogDetailPanel?: ElementRef<HTMLElement>;
  section: AdminSection = 'overview';
  errorMessage = '';
  successMessage = '';

  dashboard: DashboardStatsDto | null = null;
  statistics: AdminStatisticsDto | null = null;

  users: AdminUserDto[] = [];
  selectedUser: AdminUserDetailsDto | null = null;
  userPayments: AdminPaymentDto[] = [];
  userPendingBlogs: BlogListDto[] = [];

  blogs: AdminBlogDto[] = [];
  pendingBlogs: BlogListDto[] = [];
  selectedBlog: AdminBlogDetailsDto | BlogDetailsDto | null = null;

  payments: AdminPaymentDto[] = [];
  feedback: AdminFeedbackDto[] = [];
  issues: AdminIssueDto[] = [];
  plans: PlanResponseDto[] = [];
  editingPlanId: number | null = null;

  constructor(
    private readonly api: AdminApiService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly changeDetector: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.section = this.readSection();
    void this.loadSection();
  }

  async openSection(section: AdminSection): Promise<void> {
    this.errorMessage = '';
    this.successMessage = '';
    this.selectedBlog = null;
    this.selectedUser = null;

    await this.router.navigate(['/admin', section]);
    this.section = section;
    await this.loadSection();
  }

  private readSection(): AdminSection {
    const value = this.route.snapshot.paramMap.get('section') as AdminSection | null;
    const allowed: AdminSection[] = [
      'overview', 'users', 'blogs', 'approvals', 'payments',
      'feedback', 'issues', 'plans'
    ];
    return value && allowed.includes(value) ? value : 'overview';
  }
get chartBars(): { label: string; value: number; width: number }[] {
  if (!this.statistics) return [];

  const metrics = [
    { label: 'Blogs', value: this.statistics.totalBlogs },
    { label: 'Views', value: this.statistics.totalViews },
    { label: 'Likes', value: this.statistics.totalLikes },
    { label: 'Comments', value: this.statistics.totalComments },
    { label: 'Reposts', value: this.statistics.totalReposts }
  ];

  const maxValue = Math.max(...metrics.map(metric => metric.value), 1);

  return metrics.map(metric => ({
    ...metric,
    width: metric.value === 0
      ? 0
      : Math.max(4, (metric.value / maxValue) * 100)
  }));
}
  private async loadSection(): Promise<void> {
    this.errorMessage = '';

    try {
      switch (this.section) {
        case 'overview': {
          const [dashboard, statistics] = await Promise.all([
            this.api.getDashboard(),
            this.api.getStatistics()
          ]);
          this.dashboard = dashboard;
          this.statistics = statistics;
          break;
        }
        case 'users':
          this.users = await this.api.getUsers();
          break;
        case 'blogs':
          this.blogs = await this.api.getBlogs();
          break;
        case 'approvals':
          this.pendingBlogs = await this.api.getPendingApprovalBlogs();
          break;
        case 'payments':
          this.payments = await this.api.getPayments();
          break;
        case 'feedback':
          this.feedback = await this.api.getFeedback();
          break;
        case 'issues':
          this.issues = await this.api.getIssues();
          break;
        case 'plans':
          this.plans = await this.api.getPlans();
          break;
      }
    } catch {
      this.errorMessage = 'Could not load this section. Check the API connection and try again.';
    } finally {
      this.changeDetector.markForCheck();
    }
  }

  async viewUser(userId: number): Promise<void> {
    this.errorMessage = '';
    try {
      const [user, payments, blogs] = await Promise.all([
        this.api.getUser(userId),
        this.api.getUserPayments(userId),
        this.api.getUserPendingApprovalBlogs(userId)
      ]);
      this.selectedUser = user;
      this.userPayments = payments;
      this.userPendingBlogs = blogs;
    } catch {
      this.errorMessage = 'Could not load this user’s details.';
    } finally {
      this.changeDetector.markForCheck();
    }
  }

  async viewBlog(blogId: number): Promise<void> {
    this.errorMessage = '';
    try {
      this.selectedBlog = await this.api.getBlog(blogId);
      this.changeDetector.detectChanges();
      requestAnimationFrame(() => {
        this.blogDetailPanel?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } catch {
      this.errorMessage = 'Could not load this blog.';
    } finally {
      this.changeDetector.markForCheck();
    }
  }

  async approveBlog(blogId: number): Promise<void> {
    this.errorMessage = '';
    try {
      this.selectedBlog = await this.api.getBlogApproval(blogId);
      this.successMessage = 'Approval endpoint returned successfully.';
      this.pendingBlogs = this.pendingBlogs.filter(blog => blog.blogId !== blogId);
    } catch {
      this.errorMessage = 'The blog approval request failed.';
    } finally {
      this.changeDetector.markForCheck();
    }
  }

  async rejectBlog(blogId: number): Promise<void> {
    this.errorMessage = '';
    try {
      await this.api.rejectBlog(blogId);
      this.pendingBlogs = this.pendingBlogs.filter(blog => blog.blogId !== blogId);
      this.successMessage = 'Blog rejected.';
    } catch {
      this.errorMessage = 'Could not reject this blog.';
    } finally {
      this.changeDetector.markForCheck();
    }
  }

  async removeBlog(blogId: number): Promise<void> {
    this.errorMessage = '';
    try {
      await this.api.deleteBlog(blogId);
      this.blogs = this.blogs.filter(blog => blog.blogId !== blogId);
      this.successMessage = 'Blog deleted.';
    } catch {
      this.errorMessage = 'Could not delete this blog.';
    } finally {
      this.changeDetector.markForCheck();
    }
  }

  async resolveIssue(issueId: number): Promise<void> {
    this.errorMessage = '';
    try {
      await this.api.resolveIssue(issueId);
      this.issues = this.issues.map(issue =>
        issue.issueId === issueId ? { ...issue, status: 'Resolved' } : issue
      );
      this.successMessage = 'Issue marked as resolved.';
    } catch {
      this.errorMessage = 'Could not resolve this issue.';
    } finally {
      this.changeDetector.markForCheck();
    }
  }

  editPlan(plan: PlanResponseDto): void {
    this.editingPlanId = plan.planId;
  }

  async savePlan(plan: PlanResponseDto): Promise<void> {
    this.errorMessage = '';
    const body: UpdatePlanRequestDto = {
      name: plan.name,
      description: plan.description,
      price: Number(plan.price),
      credits: Number(plan.credits),
      isActive: plan.isActive
    };

    try {
      const updated = await this.api.updatePlan(plan.planId, body);
      this.plans = this.plans.map(item => item.planId === updated.planId ? updated : item);
      this.editingPlanId = null;
      this.successMessage = 'Plan updated.';
    } catch {
      this.errorMessage = 'Could not update this plan.';
    } finally {
      this.changeDetector.markForCheck();
    }
  }

  async removePlan(planId: number): Promise<void> {
    this.errorMessage = '';
    try {
      await this.api.deletePlan(planId);
      this.plans = this.plans.filter(plan => plan.planId !== planId);
      this.successMessage = 'Plan deleted.';
    } catch {
      this.errorMessage = 'Could not delete this plan.';
    } finally {
      this.changeDetector.markForCheck();
    }
  }

  chartPercent(value: number, max: number): number {
    if (!max) return 0;
    return Math.max(4, Math.min(100, (value / max) * 100));
  }

  trackById(_: number, item: { [key: string]: unknown }): unknown {
    return item['userId'] ?? item['blogId'] ?? item['paymentId'] ??
      item['issueId'] ?? item['feedbackId'] ?? item['planId'];
  }
}
