import { Text, Title, Tooltip } from "@mantine/core";
import { IconRosetteDiscountCheckFilled, IconUser } from "@tabler/icons-react";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import type { CardChannel } from "../types/interfaces/Card";
import { getChannelImage, resolveImageUrl } from "../utils/cardImages";
import { displayViewCount } from "../utils/displayVideoMetadata";
import { ButtonFavorite } from "./ButtonFavorite";
import classes from "./Card.module.css";
import { Image } from "./Image";

interface ChannelCardProps {
  channel: CardChannel;
  currentInstanceUri: string;
}

export const ChannelCard: FC<ChannelCardProps> = memo(
  ({ channel, currentInstanceUri }) => {
    const { t, i18n } = useTranslation();
    const image = getChannelImage(channel);

    return (
      <div className={classes.card}>
        <Link
          // Carries the name along so the channel page can show its title
          // immediately, instead of waiting on its own channel-info request
          // just for that — see ChannelDetail.tsx.
          to={`/channels/${channel.authorId}?title=${encodeURIComponent(channel.author)}`}
          className={classes.link}
          aria-label={channel.author}
        />
        <div className={classes.cover}>
          <div className={classes.placeholder}>
            {image ? (
              <div className={classes.avatar}>
                <Image
                  src={resolveImageUrl(image, currentInstanceUri)}
                  alt=""
                  className={classes.image}
                  loading="lazy"
                />
              </div>
            ) : (
              <IconUser size={40} stroke={1.5} />
            )}
          </div>
          {channel.videoCount > 0 ? (
            <span className={classes.badge}>
              {t("card.videos", { count: channel.videoCount })}
            </span>
          ) : null}
        </div>
        <div className={classes.details}>
          <div className={classes.name}>
            <Title order={3} className={classes.title} title={channel.author}>
              <Text span inherit lineClamp={1}>
                {channel.author}
              </Text>
            </Title>
            {channel.authorVerified ? (
              <Tooltip label={t("channel.author.verified")}>
                <IconRosetteDiscountCheckFilled
                  size={16}
                  className={classes.verified}
                  aria-label={t("channel.author.verified")}
                />
              </Tooltip>
            ) : null}
          </div>
          {channel.description ? (
            <Text size="sm" c="dimmed" lineClamp={2}>
              {channel.description}
            </Text>
          ) : null}
          <div className={classes.footer}>
            <Text size="xs" c="dimmed">
              {channel.subCount > 0
                ? `${displayViewCount(channel.subCount, i18n.language)} ${t("channel.subscribers")}`
                : null}
            </Text>
            <div className={classes.menu}>
              <ButtonFavorite card={channel} variant="subtle" />
            </div>
          </div>
        </div>
      </div>
    );
  },
);
