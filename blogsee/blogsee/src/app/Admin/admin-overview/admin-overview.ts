import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminApiService } from '../admin-api';
import { AdminStatisticsDto, DashboardStatsDto } from '../admin.model';

@Component({
  selector: 'app-admin-overview',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './admin-overview.html',
  styleUrl: './admin-overview.css'
})
export class AdminOverviewComponent implements OnInit {
  stats: DashboardStatsDto | null = null;
  analytics: AdminStatisticsDto | null = null;
  error = '';

  constructor(
    private readonly api: AdminApiService,
    private readonly changeDetector: ChangeDetectorRef
  ) {}

  get bars(): { label: string; value: number; width: number }[] {
    if (!this.analytics) return [];
    const items = [
      { label: 'Blogs', value: this.analytics.totalBlogs },
      { label: 'Views', value: this.analytics.totalViews },
      { label: 'Likes', value: this.analytics.totalLikes },
      { label: 'Comments', value: this.analytics.totalComments },
      { label: 'Reposts', value: this.analytics.totalReposts }
    ];
    const max = Math.max(...items.map(item => item.value), 1);
    return items.map(item => ({
      ...item,
      width: item.value === 0 ? 0 : Math.max(4, item.value / max * 100)
    }));
  }

  async ngOnInit(): Promise<void> {
    try {
      [this.stats, this.analytics] = await Promise.all([
        this.api.getDashboard(),
        this.api.getStatistics()
      ]);
    } catch {
      this.error = 'Unable to load dashboard data. Check the API connection.';
    } finally {
      this.changeDetector.markForCheck();
    }
  }
}
