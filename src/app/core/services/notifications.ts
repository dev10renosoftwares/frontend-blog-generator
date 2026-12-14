import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment.development';

import { NotificationDto } from '../../ServiceModels/v1/Notification/NotificationDto';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {

  private readonly apiUrl =
    `${environment.apiUrl}/Notifications`;

  constructor(private http: HttpClient) {}

  // ============================================
  // GET ALL NOTIFICATIONS
  // ============================================

  getNotifications(): Observable<NotificationDto[] | { data: NotificationDto[] }> {
    return this.http.get<NotificationDto[] | { data: NotificationDto[] }>(
      this.apiUrl
    );
  }


  // ============================================
  // MARK ONE NOTIFICATION AS READ
  // ============================================

  markAsRead(notificationId: number): Observable<any> {
    return this.http.put(
      `${this.apiUrl}/${notificationId}/read`,
      {}
    );
  }


  // ============================================
  // MARK ALL NOTIFICATIONS AS READ
  // ============================================

  markAllAsRead(): Observable<any> {
    return this.http.put(
      `${this.apiUrl}/read-all`,
      {}
    );
  }

}