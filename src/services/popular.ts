import type { CardVideo } from "../types/interfaces/Card";
import { fetchJsonArray } from "../utils/fetchJson";
import { getCurrentInstance } from "../utils/getCurrentInstance";

export const getPopuplars = async (): Promise<CardVideo[]> => {
  const apiUrl = (await getCurrentInstance()).uri;
  return fetchJsonArray<CardVideo>(`${apiUrl}/api/v1/popular`);
};
