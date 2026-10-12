import { IonContent } from '@ionic/angular';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { NotificationService } from '../core/services/notifications';

import { NotificationDto } from '../ServiceModels/v1/Notification/NotificationDto';
import { NotificationType } from '../Enums_TypeScript/NotificationType';


interface Notification {
  id: number;
  type: 'query' | 'reply' | 'announcement' | 'update';
  title: string;
  message: string;
  time: string;
  isRead: boolean;
  queryStatus?: 'resolved';
}


@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [
    IonContent,CommonModule],
  templateUrl: './notification.html',
  styleUrl: './notification.css'
})
export class NotificationsComponent implements OnInit {

  /* =====================================================
     SELECTED NOTIFICATION
  ===================================================== */

  selectedNotification: Notification | null = null;


  /* =====================================================
     NOTIFICATIONS
  ===================================================== */

  notifications: Notification[] = [];


  /* =====================================================
     FILTER
  ===================================================== */

  activeFilter: 'all' | 'unread' | 'read' = 'all';
 


  /* =====================================================
     CONSTRUCTOR
  ===================================================== */

  constructor(
    private notificationService: NotificationService,
    private router: Router
  ) {}


  /* =====================================================
     INITIAL LOAD
  ===================================================== */

  ngOnInit(): void {
    this.loadNotifications();
  }
 goBack(): void {
    this.router.navigate(['/']);
  }

  /* =====================================================
     LOAD NOTIFICATIONS
  ===================================================== */

  loadNotifications(): void {

    this.notificationService.getNotifications().subscribe({

      next: (response) => {

        let notificationData: NotificationDto[] = [];

        /*
         * Supports both:
         *
         * [
         *   {...},
         *   {...}
         * ]
         *
         * and:
         *
         * {
         *   data: [...]
         * }
         */

        if (Array.isArray(response)) {
          notificationData = response;
        } else if (response && Array.isArray(response.data)) {
          notificationData = response.data;
        }


        this.notifications = notificationData.map(
          notification => this.mapNotification(notification)
        );

      },

      error: (error) => {

        console.error(
          'Failed to load notifications:',
          error
        );

        this.notifications = [];

      }

    });

  }


  /* =====================================================
     MAP API DTO → UI NOTIFICATION
  ===================================================== */

  private mapNotification(
    notification: NotificationDto
  ): Notification {

    return {

      id: notification.notificationId,

      type: this.getNotificationUiType(
        notification.notificationType
      ),

      title: this.getNotificationTitle(
        notification.notificationType,
        notification.message
      ),

      message: notification.message,

      time: this.getRelativeTime(
        notification.createdAt
      ),

      isRead: notification.isRead,

      queryStatus:
        notification.notificationType === NotificationType.ReportResolved
          ? 'resolved'
          : undefined

    };

  }


  /* =====================================================
     CONVERT API TYPE → UI TYPE
  ===================================================== */

  private getNotificationUiType(
    type: NotificationType
  ): 'query' | 'reply' | 'announcement' | 'update' {

    switch (type) {

      case NotificationType.Comment:
      case NotificationType.Reply:
        return 'reply';


      case NotificationType.ReportResolved:
        return 'query';


      case NotificationType.BlogPublished:
      case NotificationType.PaymentSuccess:
        return 'announcement';


      case NotificationType.Like:
      case NotificationType.Follow:
      case NotificationType.Repost:
        return 'update';


      default:
        return 'update';
    }

  }


  /* =====================================================
     GENERATE TITLE
  ===================================================== */

  private getNotificationTitle(
    type: NotificationType,
    message: string
  ): string {

    switch (type) {

      case NotificationType.Like:
        return 'Someone liked your content';


      case NotificationType.Comment:
        return 'New comment';


      case NotificationType.Reply:
        return 'New reply';


      case NotificationType.Follow:
        return 'New follower';


      case NotificationType.Repost:
        return 'Your blog was reposted';


      case NotificationType.BlogPublished:
        return 'Blog Published';


      case NotificationType.PaymentSuccess:
        return 'Payment Successful';


      case NotificationType.ReportResolved:
        return 'Report Resolved';


      default:
        return 'New Notification';
    }

  }


  /* =====================================================
     RELATIVE TIME
  ===================================================== */

  private getRelativeTime(
    createdAt: string
  ): string {

    if (!createdAt) {
      return '';
    }


    const notificationDate =
      new Date(createdAt).getTime();

    const currentDate =
      new Date().getTime();


    const difference =
      currentDate - notificationDate;


    if (difference < 0) {
      return 'Just now';
    }


    const seconds =
      Math.floor(difference / 1000);


    const minutes =
      Math.floor(seconds / 60);


    const hours =
      Math.floor(minutes / 60);


    const days =
      Math.floor(hours / 24);


    if (seconds < 60) {
      return 'Just now';
    }


    if (minutes < 60) {

      return minutes === 1
        ? '1 minute ago'
        : `${minutes} minutes ago`;

    }


    if (hours < 24) {

      return hours === 1
        ? '1 hour ago'
        : `${hours} hours ago`;

    }


    if (days < 7) {

      return days === 1
        ? 'Yesterday'
        : `${days} days ago`;

    }


    const date =
      new Date(createdAt);

    return date.toLocaleDateString(
      'en-IN',
      {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }
    );

  }


  /* =====================================================
     OPEN NOTIFICATION
  ===================================================== */

  openNotification(
    notification: Notification
  ): void {

    this.selectedNotification =
      notification;


    /*
     * If already read, don't call API again.
     */

    if (notification.isRead) {
      return;
    }


    /*
     * Update UI immediately.
     */

    notification.isRead = true;


    /*
     * Update backend.
     */

    this.notificationService
      .markAsRead(notification.id)
      .subscribe({

        next: () => {

          console.log(
            'Notification marked as read'
          );

        },

        error: (error) => {

          console.error(
            'Failed to mark notification as read:',
            error
          );

          /*
           * Revert UI if API failed.
           */

          notification.isRead = false;

        }

      });

  }


  /* =====================================================
     CLOSE NOTIFICATION
  ===================================================== */

  closeNotification(): void {

    this.selectedNotification =
      null;

  }


  /* =====================================================
     FILTERED NOTIFICATIONS
  ===================================================== */

  get filteredNotifications(): Notification[] {

    const validNotifications =
      this.notifications.filter(
        notification => {

          /*
           * ReportResolved notifications
           * are treated as resolved queries.
           */

          if (notification.type === 'query') {

            return notification.queryStatus === 'resolved';

          }

          return true;

        }
      );


    if (this.activeFilter === 'unread') {

      return validNotifications.filter(
        notification => !notification.isRead
      );

    }


    if (this.activeFilter === 'read') {

      return validNotifications.filter(
        notification => notification.isRead
      );

    }


    return validNotifications;

  }


  /* =====================================================
     UNREAD COUNT
  ===================================================== */

  get unreadCount(): number {

    return this.notifications.filter(
      notification => !notification.isRead
    ).length;

  }


  /* =====================================================
     SET FILTER
  ===================================================== */

  setFilter(
    filter: 'all' | 'unread' | 'read'
  ): void {

    this.activeFilter =
      filter;

  }


  /* =====================================================
     MARK ONE AS READ
  ===================================================== */

  markAsRead(
    notification: Notification
  ): void {

    /*
     * Don't make another API request
     * if already read.
     */

    if (notification.isRead) {
      return;
    }


    /*
     * Update UI immediately.
     */

    notification.isRead = true;


    /*
     * Update backend.
     */

    this.notificationService
      .markAsRead(notification.id)
      .subscribe({

        next: () => {

          console.log(
            'Notification marked as read'
          );

        },

        error: (error) => {

          console.error(
            'Failed to mark notification as read:',
            error
          );

          /*
           * Revert if API fails.
           */

          notification.isRead = false;

        }

      });

  }


  /* =====================================================
     MARK ALL AS READ
  ===================================================== */

  markAllAsRead(): void {

    /*
     * Nothing to do if everything
     * is already read.
     */

    if (this.unreadCount === 0) {
      return;
    }


    /*
     * Store previous state so we can
     * revert if API fails.
     */

    const previousStates =
      this.notifications.map(
        notification => ({
          id: notification.id,
          isRead: notification.isRead
        })
      );


    /*
     * Update UI immediately.
     */

    this.notifications.forEach(
      notification => {

        notification.isRead = true;

      }
    );


    /*
     * Update backend.
     */

    this.notificationService
      .markAllAsRead()
      .subscribe({

        next: () => {

          console.log(
            'All notifications marked as read'
          );

        },

        error: (error) => {

          console.error(
            'Failed to mark all notifications as read:',
            error
          );


          /*
           * Restore previous state.
           */

          previousStates.forEach(
            previous => {

              const notification =
                this.notifications.find(
                  item =>
                    item.id === previous.id
                );


              if (notification) {

                notification.isRead =
                  previous.isRead;

              }

            }
          );

        }

      });

  }


  /* =====================================================
     ICON
  ===================================================== */

  getIcon(
    type: Notification['type']
  ): string {

    switch (type) {

      case 'query':
        return '✓';


      case 'reply':
        return '💬';


      case 'announcement':
        return '📢';


      case 'update':
        return '✨';


      default:
        return '🔔';

    }

  }

}