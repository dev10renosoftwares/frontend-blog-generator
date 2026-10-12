import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment.development';

import { CreateFeedbackDto } from '../../ServiceModels/v1/Feedback/CreateFeedbackDto';
import { FeedbackDto } from '../../ServiceModels/v1/Feedback/FeedbackDto';

@Injectable({
  providedIn: 'root'
})
export class FeedbackService {

  private apiUrl = `${environment.apiUrl}/Feedback`;

  constructor(private http: HttpClient) {}

  // Create feedback
  createFeedback(feedback: CreateFeedbackDto): Observable<FeedbackDto> {
    return this.http.post<FeedbackDto>(
      this.apiUrl,
      feedback
    );
  }

  // Get current user's feedback
  getFeedback(): Observable<FeedbackDto[]> {
    return this.http.get<FeedbackDto[]>(
      this.apiUrl
    );
  }

  // Get feedback by ID
  getFeedbackById(id: number): Observable<FeedbackDto> {
    return this.http.get<FeedbackDto>(
      `${this.apiUrl}/${id}`
    );
  }

  // Get public feedback
  getPublicFeedback(): Observable<FeedbackDto[]> {
    return this.http.get<FeedbackDto[]>(
      `${this.apiUrl}/public`
    );
  }
}