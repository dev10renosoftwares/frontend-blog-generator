import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AdminApiService } from '../admin-api';
import {
  AdminBlogDetailsDto, AdminBlogDto, AdminFeedbackDto, AdminIssueDto,
  AdminPaymentDto, AdminUserDetailsDto, AdminUserDto, BlogListDto, PlanResponseDto,
  UpdatePlanRequestDto
} from '../admin.model';

@Component({
  selector: 'app-admin-resource-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-resource-page.html',
  styleUrl: './admin-resource-page.css'
})
export class AdminResourcePageComponent implements OnInit {
  @ViewChild('blogDetailPanel') private blogDetailPanel?: ElementRef<HTMLElement>;
  section = '';
  title = '';
  error = '';
  message = '';
  users: AdminUserDto[] = [];
  selectedUser: AdminUserDetailsDto | null = null;
  userPayments: AdminPaymentDto[] = [];
  userBlogs: BlogListDto[] = [];
  blogs: AdminBlogDto[] = [];
  pendingBlogs: BlogListDto[] = [];
  selectedBlog: AdminBlogDetailsDto | null = null;
  payments: AdminPaymentDto[] = [];
  feedback: AdminFeedbackDto[] = [];
  issues: AdminIssueDto[] = [];
  plans: PlanResponseDto[] = [];
  editingId: number | null = null;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly api: AdminApiService,
    private readonly changeDetector: ChangeDetectorRef
  ) {}

  async ngOnInit(): Promise<void> {
    this.section = String(this.route.snapshot.data['section'] ?? '');
    this.title = this.section === 'approvals' ? 'Pending approvals' :
      this.section.charAt(0).toUpperCase() + this.section.slice(1);
    await this.load();
  }

  async load(): Promise<void> {
    this.error = '';
    try {
      switch (this.section) {
        case 'users': this.users = await this.api.getUsers(); break;
        case 'blogs': this.blogs = await this.api.getBlogs(); break;
        case 'approvals': this.pendingBlogs = await this.api.getPendingApprovalBlogs(); break;
        case 'payments': this.payments = await this.api.getPayments(); break;
        case 'feedback': this.feedback = await this.api.getFeedback(); break;
        case 'issues': this.issues = await this.api.getIssues(); break;
        case 'plans': this.plans = await this.api.getPlans(); break;
      }
    } catch {
      this.error = `Unable to load ${this.title.toLowerCase()}. Check the API connection and try again.`;
    } finally {
      this.changeDetector.markForCheck();
    }
  }

  async viewUser(id: number): Promise<void> {
    try {
      [this.selectedUser, this.userPayments, this.userBlogs] = await Promise.all([
        this.api.getUser(id), this.api.getUserPayments(id), this.api.getUserPendingApprovalBlogs(id)
      ]);
    } catch { this.error = 'Unable to load user details.'; }
    finally { this.changeDetector.markForCheck(); }
  }

  async viewBlog(id: number): Promise<void> {
    try {
      this.selectedBlog = await this.api.getBlog(id);
      this.changeDetector.detectChanges();
      requestAnimationFrame(() => {
        this.blogDetailPanel?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
    catch { this.error = 'Unable to load blog details.'; }
    finally { this.changeDetector.markForCheck(); }
  }

  async approve(id: number): Promise<void> {
    try {
      await this.api.getBlogApproval(id);
      this.pendingBlogs = this.pendingBlogs.filter(item => item.blogId !== id);
      this.message = 'Approval action completed.';
    } catch { this.error = 'Approval request failed.'; }
    finally { this.changeDetector.markForCheck(); }
  }

  async reject(id: number): Promise<void> {
    try {
      await this.api.rejectBlog(id);
      this.pendingBlogs = this.pendingBlogs.filter(item => item.blogId !== id);
      this.message = 'Blog rejected.';
    } catch { this.error = 'Rejection request failed.'; }
    finally { this.changeDetector.markForCheck(); }
  }

  async deleteBlog(id: number): Promise<void> {
    if (!confirm('Delete this blog?')) return;
    try {
      await this.api.deleteBlog(id);
      this.blogs = this.blogs.filter(item => item.blogId !== id);
      this.message = 'Blog deleted.';
    } catch { this.error = 'Unable to delete blog.'; }
    finally { this.changeDetector.markForCheck(); }
  }

  async resolve(id: number): Promise<void> {
    try {
      await this.api.resolveIssue(id);
      this.issues = this.issues.map(item => item.issueId === id ? { ...item, status: 'Resolved' } : item);
      this.message = 'Issue resolved.';
    } catch { this.error = 'Unable to resolve issue.'; }
    finally { this.changeDetector.markForCheck(); }
  }
showCreatePlanForm = false;

newPlan: UpdatePlanRequestDto = {
  name: '',
  description: null,
  price: 0,
  credits: 0,
  isActive: true
};

async createPlan(): Promise<void> {
  this.error = '';
  this.message = '';

  try {
    const created = await this.api.createPlan({
      name: this.newPlan.name.trim(),
      description: this.newPlan.description?.trim() || null,
      price: Number(this.newPlan.price),
      credits: Number(this.newPlan.credits),
      isActive: this.newPlan.isActive
    });

    this.plans = [created, ...this.plans];
    this.newPlan = { name: '', description: null, price: 0, credits: 0, isActive: true };
    this.showCreatePlanForm = false;
    this.message = 'Plan created.';
  } catch {
    this.error = 'Unable to create the plan. Check the API response.';
  } finally {
    this.changeDetector.markForCheck();
  }
}
  async savePlan(plan: PlanResponseDto): Promise<void> {
    try {
      const updated = await this.api.updatePlan(plan.planId, {
        name: plan.name, description: plan.description, price: Number(plan.price),
        credits: Number(plan.credits), isActive: plan.isActive
      });
      this.plans = this.plans.map(item => item.planId === updated.planId ? updated : item);
      this.editingId = null;
      this.message = 'Plan updated.';
    } catch { this.error = 'Unable to update plan.'; }
    finally { this.changeDetector.markForCheck(); }
  }

  async deletePlan(id: number): Promise<void> {
    if (!confirm('Delete this plan?')) return;
    try {
      await this.api.deletePlan(id);
      this.plans = this.plans.filter(item => item.planId !== id);
      this.message = 'Plan deleted.';
    } catch { this.error = 'Unable to delete plan.'; }
    finally { this.changeDetector.markForCheck(); }
  }
}
