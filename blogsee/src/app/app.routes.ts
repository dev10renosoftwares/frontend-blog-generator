import { Routes } from '@angular/router';

import { Dashboard } from './features/dashboard/pages/dashboard/dashboard';
import { UserDashboardComponent } from './features/user-dashboard/user-dashboard';
import { BlogDetails } from './features/blog-details/blog-details';
import { UpdateProfileComponent } from './update-profile/update-profile';
import { Feedback } from './feedback/feedback';
import { RaiseQueryComponent } from './raise-query/raise-query';
import { NotificationsComponent } from './notification/notification';
import { CreateBlogComponent } from './create-blog/create-blog';
import { CreatedblogComponent } from './createdblog/createdblog';
import { Topup } from './topup/topup';
import { Followers } from './followers/followers';
import { Following } from './following/following';
import { UserProfile } from './user-profile/user-profile';
import { Likedblog } from './likedblog/likedblog';
import { SavedBlogs } from './saved-blogs/saved-blogs';
import { ProfileActivity } from './profile-activity/profile-activity';
import { PeopleSearch } from './people-search/people-search';
import{ Createprompt } from './createprompt/createprompt';
import { UserBlogs } from './userblogs/userblogs';
import { Guidlines } from './guidlines/guidlines';
import { AdminPanelComponent } from './Admin/admin-panel/admin-panel';
import { AdminLayoutComponent} from './Admin/admin-layout/admin-layout';
import { AdminOverviewComponent} from './Admin/admin-overview/admin-overview';
import { AdminResourcePageComponent } from './Admin/admin-resource-page/admin-resource-page';
import { HomeComponent } from './home/home';

export const routes: Routes = [

  {
    path: '',   
    component: Dashboard
  },

  {
    path: 'user-dashboard',
    component: UserDashboardComponent
  },

  {
    path: 'blog-details/:id',
    component: BlogDetails
  },
  {
    path: 'update-profile',
    component: UpdateProfileComponent
  },

  {
    path: 'feedback',
    component: Feedback
  },
   
  {
    path: 'guidelines',
    component: Guidlines
  },

  {
    path: 'raise-query',
    component: RaiseQueryComponent
  },

  {
    path: 'notification',
    component: NotificationsComponent
  },

  {
    path: 'create-blog',
    component: CreateBlogComponent
  },

  {
    path: 'createdblog',
    component: CreatedblogComponent
  },

  {
    path: 'topup',
    component: Topup
  },
  {
    path: 'followers',
    component: Followers
  },
  {
    path: 'followers/:userId',
    component: Followers
  },
  {
    path: 'following',
    component: Following
  },
  {
    path: 'following/:userId',
    component: Following
  },
  {
    path: 'userprofile',
    component: UserProfile
  },
  {
    path: 'userprofile/:userId',
    component: UserProfile
  },
  {
    path: 'likedblog',
    component: Likedblog
  },
  {
    path: 'saved-blogs',
    component: SavedBlogs
  },
  {
    path: 'activity',
    component: ProfileActivity
  },
  {
    path: 'people',
    component: PeopleSearch
  },
 {
    path: 'createdblog/:blogId',
    component: CreatedblogComponent
  },
  {
    path: 'create-prompt',
    component: Createprompt
  },
   {
    path: 'userblogs',
    component: UserBlogs
  },
  {
    path: 'admin',
    component: AdminLayoutComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'overview' },
      { path: 'overview', component: AdminOverviewComponent },
      { path: 'users', component: AdminResourcePageComponent, data: { section: 'users' } },
      { path: 'blogs', component: AdminResourcePageComponent, data: { section: 'blogs' } },
      { path: 'approvals', component: AdminResourcePageComponent, data: { section: 'approvals' } },
      { path: 'payments', component: AdminResourcePageComponent, data: { section: 'payments' } },
      { path: 'feedback', component: AdminResourcePageComponent, data: { section: 'feedback' } },
      { path: 'issues', component: AdminResourcePageComponent, data: { section: 'issues' } },
      { path: 'plans', component: AdminResourcePageComponent, data: { section: 'plans' } }
    ]
  }
];
