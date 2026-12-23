export const ClaimStatus = { Pending: 0, Accepted: 1, Declined: 2 } as const;

/** Someone says that a found item is theirs. */
export interface Claim {
  id: string;
  itemPostId: string;
  /** Empty after old chats are deleted. */
  chatId: string | null;
  claimantId: string;
  claimantFullName: string;
  details: string;
  /** In manats. */
  reward: number | null;
  status: number;
  createdAt: string;
}
