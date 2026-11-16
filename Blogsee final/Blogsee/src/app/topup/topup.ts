import { IonContent } from '@ionic/angular/ion-content';

import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, NgZone, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '../../environments/environment.development';
import { ConfirmPaymentRequestDto } from '../ServiceModels/v1/Payment/ConfirmPaymentRequestDto';
import { CreatePaymentOrderRequestDto } from '../ServiceModels/v1/Payment/CreatePaymentOrderRequestDto';
import { CreatePaymentOrderResponseDto } from '../ServiceModels/v1/Payment/CreatePaymentOrderResponseDto';

export interface PlanResponseDto {
  planId: number;
  name: string;
  description: string | null;
  price: number;
  credits: number;
  isActive: boolean;
  createdAt: string;
}

interface TopupPlan {
  id: number;
  name: string;
  price: number;
  credits: number;
  features: string[];
}

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpaySuccessResponse) => void;
  modal: { ondismiss: () => void };
  theme: { color: string };
}

interface RazorpayCheckout {
  open(): void;
}

interface RazorpayConstructor {
  new (options: RazorpayOptions): RazorpayCheckout;
}

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

@Component({
  selector: 'app-topup',
  standalone: true,
  imports: [IonContent],
  templateUrl: './topup.html',
  styleUrl: './topup.css'
})
export class Topup implements OnInit {
  currentCredits = 0;
  plans: TopupPlan[] = [];
  isLoadingPlans = false;
  purchasingPlanId: number | null = null;
  paymentMessage = '';

  private readonly apiUrl = environment.apiUrl;
  private razorpayScriptPromise?: Promise<void>;

  constructor(
    private readonly http: HttpClient,
    private readonly router: Router,
    private readonly cdr: ChangeDetectorRef,
    private readonly zone: NgZone
  ) {}

  ngOnInit(): void {
    this.loadPlans();
  }

  private loadPlans(): void {
    this.isLoadingPlans = true;
    this.http.get<unknown>(`${this.apiUrl}/Plans`).subscribe({
      next: (response) => {
        const apiPlans = this.extractPlans(response);

        this.plans = apiPlans
          .filter((plan) => plan.isActive !== false)
          .map((plan) => {
            const features = [`${plan.credits} Credits`];

            if (plan.description?.trim()) {
              features.push(plan.description.trim());
            }

            features.push('Access to all basic features', 'Standard support');

            return {
              id: Number(plan.planId),
              name: plan.name,
              price: Number(plan.price),
              credits: Number(plan.credits),
              features
            };
          });

        this.isLoadingPlans = false;
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Plans API Error:', error);
        this.plans = [];
        this.isLoadingPlans = false;
        this.paymentMessage = this.getErrorMessage(error, 'Could not load plans. Please try again.');
        this.cdr.detectChanges();
      }
    });
  }

  private extractPlans(response: unknown): PlanResponseDto[] {
    if (Array.isArray(response)) {
      return response as PlanResponseDto[];
    }

    if (!response || typeof response !== 'object') {
      return [];
    }

    const body = response as Record<string, unknown>;
    const data = body['data'];
    const result = body['result'];
    const items = body['items'];

    if (Array.isArray(data)) return data as PlanResponseDto[];
    if (Array.isArray(result)) return result as PlanResponseDto[];
    if (Array.isArray(items)) return items as PlanResponseDto[];
    if (data && typeof data === 'object' && Array.isArray((data as Record<string, unknown>)['items'])) {
      return (data as { items: PlanResponseDto[] }).items;
    }

    return [];
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  async buyPlan(plan: TopupPlan): Promise<void> {
    if (this.purchasingPlanId !== null) {
      return;
    }

    this.purchasingPlanId = plan.id;
    this.paymentMessage = '';

    try {
      await this.loadRazorpayScript();

      const request: CreatePaymentOrderRequestDto = { planId: plan.id };
      this.http.post<unknown>(`${this.apiUrl}/Payment/create-order`, request).subscribe({
        next: (response) => {
          const order = this.unwrapResponse<CreatePaymentOrderResponseDto>(response);

          if (!order?.success || !order.razorpayOrderId || !order.razorpayKeyId) {
            this.finishPurchase('Could not create a payment order. Please try again.');
            return;
          }

          if (!window.Razorpay) {
            this.finishPurchase('The payment checkout could not be loaded. Please try again.');
            return;
          }

          const checkout = new window.Razorpay({
            key: order.razorpayKeyId,
            amount: order.amount,
            currency: order.currency,
            name: 'Blogsee',
            description: `${plan.name} plan - ${plan.credits} credits`,
            order_id: order.razorpayOrderId,
            handler: (razorpayResponse) => {
              this.zone.run(() => this.verifyPayment(order, razorpayResponse));
            },
            modal: {
              ondismiss: () => this.zone.run(() => this.finishPurchase('Payment was cancelled.'))
            },
            theme: { color: '#6c5ce7' }
          });

          checkout.open();
        },
        error: (error: HttpErrorResponse) => {
          console.error('Create payment order API error:', error);
          this.finishPurchase(this.getErrorMessage(error, 'Could not start the payment. Please try again.'));
        }
      });
    } catch (error) {
      console.error('Could not load Razorpay checkout:', error);
      this.finishPurchase('The payment checkout could not be loaded. Check your connection and try again.');
    }
  }

  private verifyPayment(
    order: CreatePaymentOrderResponseDto,
    razorpayResponse: RazorpaySuccessResponse
  ): void {
    const request: ConfirmPaymentRequestDto = {
      paymentId: order.paymentId,
      razorpayOrderId: razorpayResponse.razorpay_order_id,
      razorpayPaymentId: razorpayResponse.razorpay_payment_id,
      razorpaySignature: razorpayResponse.razorpay_signature
    };

    this.http.post<unknown>(`${this.apiUrl}/Payment/verify`, request).subscribe({
      next: (response) => {
        const result = this.unwrapResponse<Record<string, unknown>>(response);

        if (result?.['success'] === false) {
          this.finishPurchase(String(result['message'] || 'Payment verification failed.'));
          return;
        }

        this.finishPurchase('Payment successful. Your credits will be available shortly.');
      },
      error: (error: HttpErrorResponse) => {
        console.error('Verify payment API error:', error);
        this.finishPurchase(this.getErrorMessage(error, 'Payment verification failed. Please contact support if you were charged.'));
      }
    });
  }

  private loadRazorpayScript(): Promise<void> {
    if (window.Razorpay) {
      return Promise.resolve();
    }

    if (!this.razorpayScriptPromise) {
      this.razorpayScriptPromise = new Promise<void>((resolve, reject) => {
        const existingScript = document.querySelector<HTMLScriptElement>(
          'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
        );

        const script = existingScript ?? document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        script.onload = () => window.Razorpay ? resolve() : reject(new Error('Razorpay checkout unavailable'));
        script.onerror = () => reject(new Error('Failed to load Razorpay checkout'));

        if (!existingScript) {
          document.body.appendChild(script);
        }
      }).catch((error: unknown) => {
        this.razorpayScriptPromise = undefined;
        throw error;
      });
    }

    return this.razorpayScriptPromise;
  }

  private unwrapResponse<T>(response: unknown): T {
    if (response && typeof response === 'object') {
      const body = response as Record<string, unknown>;
      if (body['data'] && typeof body['data'] === 'object') return body['data'] as T;
      if (body['result'] && typeof body['result'] === 'object') return body['result'] as T;
    }

    return response as T;
  }

  private finishPurchase(message: string): void {
    this.purchasingPlanId = null;
    this.paymentMessage = message;
    this.cdr.detectChanges();
  }

  private getErrorMessage(error: HttpErrorResponse, fallback: string): string {
    const apiMessage = error.error?.message ?? error.error?.title;
    return typeof apiMessage === 'string' && apiMessage.trim() ? apiMessage : fallback;
  }
}
