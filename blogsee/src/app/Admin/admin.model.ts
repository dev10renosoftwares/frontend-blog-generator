export interface DashboardStatsDto {
    totalUsers: number;
    totalBlogs: number;
    totalPublishedBlogs: number;
    totalPayments: number;
    totalRevenue: number;
    totalFeedback: number;
    pendingFeedback: number;
    totalIssues: number;
    pendingIssues: number;
    totalReports: number;
    pendingReports: number;
}
export interface AdminUserDto {
    userId: number;
    userName: string;
    email: string;
    role: string;
    profilePictureUrl: string | null;
    availableCredits: number;
    isBlocked: boolean;
    createdAt: string;
}
export interface AdminUserDetailsDto extends AdminUserDto {
    totalBlogs: number;
    totalLikes: number;
    totalComments: number;
    totalPayments: number;
}
export interface AdminStatisticsDto {
    totalUsers: number;
    activeUsers: number;
    blockedUsers: number;
    totalBlogs: number;
    publishedBlogs: number;
    totalViews: number;
    totalLikes: number;
    totalComments: number;
    totalReposts: number;
    totalPayments: number;
    totalRevenue: number;
}
export interface AdminPaymentDto {
    paymentId: number;
    userId: number;
    userName: string;
    amount: number;
    status: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    createdAt: string;
}
export interface AdminIssueDto {
    issueId: number;
    userId: number;
    userName: string;
    subject: string;
    description: string;
    status: string;
    createdAt: string;
}
export interface AdminFeedbackDto {
    feedbackId: number;
    userId: number;
    userName: string;
    message: string;
    isResolved: boolean;
    createdAt: string;
}
export interface AdminBlogDto {
    blogId: number;
    userId: number;
    userName: string;
    title: string;
    excerpt: string | null;
    isPublished: boolean;
    createdAt: string;
    publishedAt: string | null;
}
export interface AdminBlogDetailsDto extends AdminBlogDto {
    content: string;
    views: number;
    likes: number;
    comments: number;
    reposts: number;
}
export interface BlogListDto {
    blogId: number;
    title: string;
    category: string;
    wordCount: number;
    createdAt: string;
    updatedAt: string;
}
export interface BlogDetailsDto {
    blogId: number;
    title: string;
    prompt: string;
    content: string;
    tone: string;
    audience: string;
    category: string;
    wordCount: number;
    creditsUsed: number;
    createdAt: string;
    updatedAt: string;
}
export interface PlanResponseDto {
    planId: number;
    name: string;
    description: string | null;
    price: number;
    credits: number;
    isActive: boolean;
    createdAt: string;
}
export interface UpdatePlanRequestDto {
    name: string;
    description: string | null;
    price: number;
    credits: number;
    isActive: boolean;
}
