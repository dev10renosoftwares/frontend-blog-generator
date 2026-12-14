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
import{ Createprompt } from './createprompt/createprompt';
import { Guidlines } from './guidlines/guidlines'; 
import { UserBlogs } from './userblogs/userblogs';
import { PeopleSearch } from './people-search/people-search';
import { AdminLayoutComponent } from './Admin/admin-layout/admin-layout';
import { AdminOverviewComponent } from './Admin/admin-overview/admin-overview';
import { AdminResourcePageComponent } from './Admin/admin-resource-page/admin-resource-page';
import { authGuard } from './core/guard';
import { ProfileActivity } from './profile-activity/profile-activity';
import { SettingsPage } from './settings/settings';
import { AboutPage } from './about/about';
import { ContactUsPage } from './contact-us/contact-us';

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
    path: 'raise-query',
    component: RaiseQueryComponent,
    canActivate: [authGuard],
    data: { authAction: 'raise a query' }
  },

  {
    path: 'notification',
    component: NotificationsComponent
  },
  {
    path: 'settings',
    component: SettingsPage
  },
  {
    path: 'about',
    component: AboutPage
  },
  {
    path: 'contact-us',
    component: ContactUsPage
  },

  {
    path: 'create-blog',
    component: CreateBlogComponent,
    canActivate: [authGuard],
    data: { authAction: 'create a blog' }
  },

  {
    path: 'createdblog',
    component: CreatedblogComponent,
    canActivate: [authGuard],
    data: { authAction: 'manage your blog' }
  },

  {
    path: 'topup',
    component: Topup,
    canActivate: [authGuard],
    data: { authAction: 'purchase credits' }
  },
  {
    path: 'followers',
    component: Followers
  },
  {
    path: 'following',
    component: Following
  },
 {path:'activity',
  component:ProfileActivity},
  {
    path: 'followers/:userId',
    component: Followers
  },
  {
    path: 'following/:userId',
    component: Following
  },
  {
    path: 'people',
    component: PeopleSearch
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
    path: 'createdblog/:blogId',
    component: CreatedblogComponent,
    canActivate: [authGuard],
    data: { authAction: 'manage your blog' }
  },
  {
    path: 'create-prompt',
    component: Createprompt
  },
  {
path:'guidelines',
component: Guidlines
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
