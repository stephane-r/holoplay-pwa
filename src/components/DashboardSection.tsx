import { Flex, Title } from "@mantine/core";
import type { FC, PropsWithChildren } from "react";

import { LinkSeeAll, type SeeAllPath } from "./LinkSeeAll";

interface DashboardSectionProps {
  title: string;
  seeAll?: SeeAllPath;
}

export const DashboardSection: FC<PropsWithChildren<DashboardSectionProps>> = ({
  title,
  seeAll,
  children,
}) => (
  <section>
    <Flex align="baseline" gap={12} mb="lg">
      <Title order={2}>{title}</Title>
      {seeAll ? <LinkSeeAll to={seeAll} /> : null}
    </Flex>
    {children}
  </section>
);
