import { PaymentStatus } from "../../../Enums_TypeScript/PaymentStatus";
export interface PaymentHistoryDto {
  paymentId: number;
  planId: number;
  amount: number;
  creditsPurchased: number;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  paymentStatus: PaymentStatus;
  purchasedAt: string;
}
