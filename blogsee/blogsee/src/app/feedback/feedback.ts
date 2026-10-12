import { IonContent } from '@ionic/angular';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { FeedbackService } from '../core/services/feedback';
import { FeedbackDto } from '../ServiceModels/v1/Feedback/FeedbackDto';
import { CreateFeedbackDto } from '../ServiceModels/v1/Feedback/CreateFeedbackDto';

@Component({
  selector: 'app-feedback',
  standalone: true,
  imports: [
    IonContent,
    CommonModule,
    FormsModule
  ],
  templateUrl: './feedback.html',
  styleUrl: './feedback.css'
})
export class Feedback implements OnInit {

  // Selected star rating
  selectedRating: number = 0;

  // Feedback subject
  subject: string = '';

  // Feedback message
  message: string = '';

  // Whether feedback can be displayed publicly
  isPublic: boolean = true;

  // Previous feedback
  feedbackHistory: FeedbackDto[] = [];

  // Submit state
  submitting: boolean = false;

  // Messages
  successMessage: string = '';
  errorMessage: string = '';

  constructor(
    private router: Router,
    private feedbackService: FeedbackService
  ) {}

  ngOnInit(): void {
    this.loadFeedbackHistory();
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  selectRating(rating: number): void {
    this.selectedRating = rating;
  }

  loadFeedbackHistory(): void {

    this.feedbackService.getFeedback().subscribe({
      next: (response: FeedbackDto[]) => {

        this.feedbackHistory = response;

      },

      error: (error) => {

        console.error('Error loading feedback:', error);

      }
    });

  }

  submitFeedback(): void {

    this.successMessage = '';
    this.errorMessage = '';

    // Validate subject
    if (!this.subject.trim()) {
      this.errorMessage = 'Please enter a subject.';
      return;
    }

    // Validate rating
    if (this.selectedRating === 0) {
      this.errorMessage = 'Please select a rating.';
      return;
    }

    // Validate message
    if (!this.message.trim()) {
      this.errorMessage = 'Please enter your feedback.';
      return;
    }

    const feedback: CreateFeedbackDto = {
      subject: this.subject.trim(),
      message: this.message.trim(),
      rating: this.selectedRating,
      isPublic: this.isPublic
    };

    this.submitting = true;

    this.feedbackService.createFeedback(feedback).subscribe({

      next: (response: FeedbackDto) => {

        console.log('Feedback submitted:', response);

        this.successMessage = 'Thank you! Your feedback has been submitted.';

        // Clear form
        this.subject = '';
        this.message = '';
        this.selectedRating = 0;

        this.submitting = false;

        // Reload previous feedback
        this.loadFeedbackHistory();

      },

      error: (error) => {

        console.error('Error submitting feedback:', error);

        this.errorMessage = 'Unable to submit feedback. Please try again.';

        this.submitting = false;

      }

    });

  }
}