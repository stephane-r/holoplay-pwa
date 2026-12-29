import { type FC, memo } from "react";
import { Link } from "react-router-dom";

import { useAppColorScheme } from "../hooks/useAppColorScheme";
import classes from "./Logo.module.css";

const LOGO_MAP = {
  dark: "logo-holoplay-white.png",
  light: "logo-holoplay-blue.png",
};

interface LogoProps {
  nameHidden?: boolean;
}

export const Logo: FC<LogoProps> = memo(({ nameHidden = false }) => {
  const colorScheme = useAppColorScheme();

  return (
    <Link to="/" className={classes.logo} aria-label="HoloPlay">
      <img
        src={`${import.meta.env.BASE_URL}${LOGO_MAP[colorScheme]}`}
        width={36}
        alt=""
      />
      <span className={classes.name} data-hidden={nameHidden}>
        HoloPlay
      </span>
    </Link>
  );
});
