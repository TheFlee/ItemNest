export interface MatchAlert {
  id: string;
  isRead: boolean;
  createdAt: string;
  /** My post. */
  postSlug: string;
  postTitle: string;
  /** The newer post that may be about the same item. */
  matchSlug: string;
  matchTitle: string;
  matchType: number;
  matchLocation: string;
  matchImageUrl: string | null;
}
