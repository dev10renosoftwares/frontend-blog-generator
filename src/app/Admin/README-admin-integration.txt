BlogSee admin module integration

Copy this Admin folder to: src/app/Admin
Keep the capital A in Admin consistent with the imports below.

Import the standalone components from their actual files in your app.routes.ts:

import { AdminLayoutComponent } from './Admin/admin-layout/admin-layout';
import { AdminOverviewComponent } from './Admin/admin-overview/admin-overview';
import { AdminResourcePageComponent } from './Admin/admin-resource-page/admin-resource-page';

Add these routes to the existing routes array (do not add a second export):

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

The API service now supports either direct arrays/objects or common API envelopes such
as { data: [...] }, { result: { items: [...] } }, and { data: { user: {...} } }.
It prefers populated entity arrays over unrelated empty arrays in metadata. The admin
pages also call ChangeDetectorRef.markForCheck() after Promise completion so updates are
rendered in zoneless/OnPush Angular configurations. The code keeps the existing
Promise-based HttpClient pattern and existing DTO definitions.
If an endpoint returns HTTP 200 with a different response shape, inspect that endpoint's
Network > Response body and add its wrapper property to the unwrapping keys in admin-api.ts.

The API service expects environment.apiUrl to contain the API base ending before /Admin,
for example http://192.168.29.71:5229/api/v1.
