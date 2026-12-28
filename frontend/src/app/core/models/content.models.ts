import type { DonationStatus, PaymentMethod } from './api.models';

/** Content-domain contracts shared by the public site and the admin panel. */

export interface NavItem {
  id: number;
  location: string;
  parentId: number | null;
  label: string;
  url: string;
  sortOrder: number;
  visible: boolean;
  openNewTab: boolean;
  children: NavItem[];
}

export interface HomepageSection {
  id: number;
  sectionKey: string;
  sectionType: string;
  title: string | null;
  subtitle: string | null;
  body: string | null;
  imageId: number | null;
  imageUrl: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  secondaryCtaLabel: string | null;
  secondaryCtaUrl: string | null;
  sortOrder: number;
  enabled: boolean;
}

/**
 * A headline number on the homepage.
 *
 * The backend returns only metrics that an editor published AND recorded a source for, so an
 * empty array means "nothing configured yet", not "zero". The homepage treats those two cases
 * differently: it hides the section entirely rather than printing 0 students supported.
 */
export interface ImpactMetric {
  key: string;
  label: string;
  value: number;
  unit: string | null;
}

export interface CmsPage {
  id: number;
  slug: string;
  title: string;
  subtitle: string | null;
  excerpt: string | null;
  contentHtml: string | null;
  pageType: string;
  template: string;
  heroImageUrl: string | null;
  heroImageId: number | null;
  status: string;
  seoTitle: string | null;
  seoDescription: string | null;
  ogImageUrl: string | null;
  ogImageId: number | null;
  noIndex: boolean;
  showInNavigation: boolean;
  sortOrder: number;
  publishedAt: string | null;
  scheduledPublishAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PageRevision {
  id: number;
  pageId: number;
  title: string;
  contentHtml: string | null;
  createdBy: number | null;
  createdAt: string;
}

export interface PublicPage {
  slug: string;
  title: string;
  subtitle: string | null;
  excerpt: string | null;
  contentHtml: string | null;
  pageType: string;
  heroImageUrl: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  ogImageUrl: string | null;
  noIndex: boolean;
  publishedAt: string | null;
  updatedAt: string;
}

export interface Program {
  id: number;
  slug: string;
  title: string;
  shortDescription: string | null;
  descriptionHtml: string | null;
  icon: string | null;
  coverImageId: number | null;
  coverImageUrl: string | null;
  status: string;
  featured: boolean;
  sortOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: number;
  slug: string;
  title: string;
  categoryId: number | null;
  categoryName: string | null;
  programId: number | null;
  shortDescription: string | null;
  descriptionHtml: string | null;
  coverImageId: number | null;
  coverImageUrl: string | null;
  location: string | null;
  status: 'PLANNED' | 'ACTIVE' | 'COMPLETED' | 'ON_HOLD';
  publishStatus: string;
  startDate: string | null;
  endDate: string | null;
  /** Financial metrics are omitted by the API when no verified value is recorded. */
  budgetAmount?: number | null;
  spentAmount?: number | null;
  beneficiaryCount?: number | null;
  featured: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectCategory {
  id: number;
  slug: string;
  name: string;
}

export interface Campaign {
  id: number;
  slug: string;
  title: string;
  shortDescription: string | null;
  descriptionHtml: string | null;
  coverImageId: number | null;
  coverImageUrl: string | null;
  goalAmount: number;
  raisedAmount: number;
  progressPercent: number;
  currency: string;
  startDate: string | null;
  endDate: string | null;
  status: string;
  featured: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NewsArticle {
  id: number;
  slug: string;
  title: string;
  categoryId: number | null;
  categoryName: string | null;
  excerpt: string | null;
  contentHtml: string | null;
  coverImageId: number | null;
  coverImageUrl: string | null;
  authorName: string | null;
  status: string;
  featured: boolean;
  tags: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string | null;
  scheduledPublishAt: string | null;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface NewsCategory {
  id: number;
  slug: string;
  name: string;
}

export interface EventItem {
  id: number;
  slug: string;
  title: string;
  descriptionHtml: string | null;
  coverImageId: number | null;
  coverImageUrl: string | null;
  locationName: string | null;
  address: string | null;
  startsAt: string;
  endsAt: string | null;
  registrationUrl: string | null;
  capacity: number | null;
  status: string;
  featured: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GalleryImage {
  id: number;
  mediaId: number;
  url: string;
  altText: string | null;
  caption: string | null;
  sortOrder: number;
}

export interface GalleryAlbum {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  coverImageId: number | null;
  coverImageUrl: string | null;
  status: string;
  sortOrder: number;
  imageCount: number;
  images: GalleryImage[];
  createdAt: string;
  updatedAt: string;
}

export interface ReportDocument {
  id: number;
  reportType: 'ANNUAL_REPORT' | 'FINANCIAL_STATEMENT' | 'AUDIT' | 'POLICY' | 'OTHER';
  title: string;
  description: string | null;
  documentMediaId: number;
  documentUrl: string | null;
  documentFilename: string | null;
  documentSizeBytes: number;
  periodYear: number | null;
  status: string;
  publishedAt: string | null;
  downloadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Donor {
  id: number;
  fullName: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  anonymous: boolean;
  notes: string | null;
}

export interface Donation {
  id: number;
  referenceNumber: string;
  donor: Donor;
  campaignId: number | null;
  campaignTitle: string | null;
  projectId: number | null;
  amount: number;
  currency: string;
  paymentMethod: PaymentMethod;
  status: DonationStatus;
  transactionReference: string | null;
  donationDate: string;
  verifiedAt: string | null;
  verifiedBy: number | null;
  rejectionReason: string | null;
  receiptNumber: string | null;
  receiptIssuedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export type { PaymentMethod };

export interface FinancialSummary {
  verifiedTotal: number;
  pendingTotal: number;
  verifiedCount: number;
  pendingCount: number;
  donorCount: number;
  currency: string;
  monthly: { month: string; total: number; count: number }[];
  byMethod: { method: string; total: number; count: number }[];
}

export interface VolunteerApplication {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  city: string | null;
  occupation: string | null;
  availability: string | null;
  areaOfInterest: string | null;
  motivation: string;
  skills: string | null;
  status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN';
  reviewedBy: number | null;
  reviewedAt: string | null;
  reviewNotes: string | null;
  volunteerId: number | null;
  createdAt: string;
}

export interface Volunteer {
  id: number;
  applicationId: number | null;
  fullName: string;
  email: string;
  phone: string | null;
  city: string | null;
  areaOfInterest: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'ALUMNI';
  joinedOn: string;
  totalHours: number;
  notes: string | null;
}

export interface Inquiry {
  id: number;
  inquiryType: string;
  fullName: string;
  email: string;
  phone: string | null;
  organization: string | null;
  subject: string;
  message: string;
  status: 'NEW' | 'IN_PROGRESS' | 'RESPONDED' | 'CLOSED' | 'SPAM';
  assignedTo: number | null;
  internalNotes: string | null;
  respondedAt: string | null;
  ipAddress: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  link: string | null;
  category: string;
  read: boolean;
  readAt: string | null;
  createdAt: string;
}
