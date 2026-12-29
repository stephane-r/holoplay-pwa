import {
  ActionIcon,
  type ActionIconProps,
  Menu,
  useMantineTheme,
} from "@mantine/core";
import { IconHeart, IconHeartFilled } from "@tabler/icons-react";
import { type FC, memo } from "react";
import { useTranslation } from "react-i18next";

import { useIsFavorite } from "../providers/Favorite";
import { usePlayerVideo } from "../providers/Player";
import { database } from "../services/database";
import type { Card } from "../types/interfaces/Card";
import {
  formatedCardChannel,
  formatedCardPlaylist,
  formatedCardVideo,
} from "../utils/formatData";
import { notifyError } from "../utils/notify";
import { PlayerIconButton } from "./PlayerIconButton";

interface ButtonFavoriteProps extends ActionIconProps {
  card?: Card;
  iconSize?: number;
  buttonSize?: number;
  render?: "menu" | "player";
}

export const ButtonFavorite: FC<ButtonFavoriteProps> = memo(
  ({
    card: parentCard,
    iconSize = 18,
    variant = "default",
    radius = "md",
    buttonSize = 36,
    render = null,
  }) => {
    const { video: currentVideo } = usePlayerVideo();
    const { t } = useTranslation();
    const theme = useMantineTheme();

    const card =
      parentCard ?? (currentVideo && formatedCardVideo(currentVideo));
    const isFavorite = useIsFavorite(card);

    if (!card) {
      return null;
    }

    const handleAdd = async () => {
      const formatedCard = (() => {
        switch (card.type) {
          case "channel":
            return formatedCardChannel(card);
          case "playlist":
            return formatedCardPlaylist(card);
          default:
            return formatedCardVideo(card);
        }
      })();

      // One write per favorite (see database.addFavorite): two quick taps on
      // different hearts used to rewrite the whole list from the same stale
      // snapshot, losing one of them.
      await database.addFavorite(formatedCard);
    };

    const handleDelete = async () => {
      await database.removeFavorite(card);
    };

    const handleClick = async () => {
      try {
        await (isFavorite ? handleDelete() : handleAdd());
      } catch (error) {
        // Still logged: the notification doesn't say what went wrong.
        console.error(error);
        notifyError({
          title: t("error"),
          message: t(
            isFavorite
              ? "button.favorite.remove.error"
              : "button.favorite.add.error",
          ),
        });
      }
    };

    const Icon = isFavorite ? IconHeartFilled : IconHeart;

    if (render === "menu") {
      return (
        <Menu.Item
          onClick={handleClick}
          leftSection={
            <Icon
              size={iconSize}
              style={isFavorite ? { color: theme.colors.pink[8] } : {}}
            />
          }
        >
          {t(isFavorite ? "button.favorite.remove" : "button.favorite.add")}
        </Menu.Item>
      );
    }

    if (render === "player") {
      return (
        <PlayerIconButton
          label={t(
            isFavorite ? "button.favorite.remove" : "button.favorite.add",
          )}
          onClick={handleClick}
        >
          <Icon size={iconSize} stroke={1.8} />
        </PlayerIconButton>
      );
    }

    return (
      <ActionIcon
        variant={isFavorite ? "filled" : variant}
        color={isFavorite ? "pink" : "gray"}
        radius={radius}
        size={buttonSize}
        onClick={handleClick}
        aria-label={t(
          isFavorite ? "button.favorite.remove" : "button.favorite.add",
        )}
      >
        <Icon color="pink" size={iconSize} stroke={1.5} />
      </ActionIcon>
    );
  },
);
