export interface ItemImage {
  id: string;
  imageUrl: string;
  createdAt: string;
}

export interface ItemPost {
  id: string;
  slug: string;
  title: string;
  description: string;
  type: number;
  status: number;
  color: number;
  location: string;
  eventDate: string;
  createdAt: string;
  updatedAt: string | null;
  categoryId: number;
  /** In manats. Only lost posts have one. */
  reward: number | null;
  categoryName: string;
  userId: string;
  userFullName: string;
  /** Items the author has returned to other people. Filled only when one post is loaded. */
  userReturnedCount: number;
  primaryImageUrl: string;
  isOwner: boolean;
  isFavorited: boolean;
  images: ItemImage[];
}

export interface PagedResponse<T> {
  items: T[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface PostFilterParams {
  pageNumber?: number;
  pageSize?: number;
  type?: number;
  status?: number;
  color?: number;
  hasReward?: boolean;
  categoryId?: number;
  location?: string;
  searchTerm?: string;
  sortBy?: string;
  sortDirection?: string;
}

export interface CreatePostRequest {
  title: string;
  description: string;
  type: number;
  color: number;
  location: string;
  eventDate: string;
  categoryId: number;
  /** In manats. Only lost posts have one. */
  reward: number | null;
}

export interface UpdatePostRequest {
  title: string;
  description: string;
  color: number;
  location: string;
  eventDate: string;
  categoryId: number;
  /** In manats. Only lost posts have one. */
  reward: number | null;
  status: number;
  /** Who brought a lost item back. */
  returnedByUserId?: string;
}

export interface MatchedItemPost {
  id: string;
  slug: string;
  title: string;
  description: string;
  location: string;
  eventDate: string;
  categoryId: number;
  /** In manats. Only lost posts have one. */
  reward: number | null;
  categoryName: string;
  matchScore: number;
  images: ItemImage[];
}