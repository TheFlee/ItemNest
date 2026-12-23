import api from "./axios";
import type { Claim } from "../types/claim";

export async function createClaim(
  postId: string,
  request: { details: string; reward: number | null }
): Promise<Claim> {
  const response = await api.post<Claim>(`/itemposts/${postId}/claims`, request);
  return response.data;
}

/** All claims on the post for its finder; for anyone else only their own. */
export async function getPostClaims(postId: string): Promise<Claim[]> {
  const response = await api.get<Claim[]>(`/itemposts/${postId}/claims`);
  return response.data;
}

export async function answerClaim(claimId: string, status: number): Promise<Claim> {
  const response = await api.put<Claim>(`/claims/${claimId}`, { status });
  return response.data;
}
