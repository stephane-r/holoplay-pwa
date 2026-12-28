import { useQuery } from "@tanstack/react-query";

import { retryWhileNoInstance } from "../queryClient";
import { getChannel } from "../services/channel";

export const useGetChannel = (authorId: string) => {
  const { data, error } = useQuery({
    queryKey: ["channel", authorId],
    queryFn: () => getChannel(authorId),
    retry: retryWhileNoInstance,
    retryDelay: 200,
  });

  return { channel: data ?? null, error };
};
