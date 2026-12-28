import type { CardVideo } from "../types/interfaces/Card";
import { invidiousFetchArray } from "./invidious";

export const getPopuplars = () =>
  invidiousFetchArray<CardVideo>("/api/v1/popular");
