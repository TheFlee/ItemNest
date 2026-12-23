export interface ItemImage {
  id: string;
  imageUrl: string;
  createdAt: string;
}

/** Approximate point on the map. */
export interface MapPoint {
  latitude: number;
  longitude: number;
}

export interface MapPost extends MapPoint {
  id: string;
  slug: string;
  title: string;
  type: number;
  location: string;
  /** In manats. */
  reward: number | null;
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
  /** Set together with the longitude or not at all. */
  latitude: number | null;
  longitude: number | null;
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
  /** Set together with the longitude or not at all. */
  latitude: number | null;
  longitude: number | null;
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
  /** Set together with the longitude or not at all. */
  latitude: number | null;
  longitude: number | null;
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