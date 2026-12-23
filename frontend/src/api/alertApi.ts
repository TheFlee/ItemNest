import api from "./axios";
import type { MatchAlert } from "../types/alert";

export async function getAlerts(): Promise<MatchAlert[]> {
  const response = await api.get<MatchAlert[]>("/alerts");
  return response.data;
}

export async function markAlertsRead(): Promise<void> {
  await api.put("/alerts/read");
}
