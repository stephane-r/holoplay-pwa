import type { FC, ReactNode } from "react";

import type { GenreMotifName } from "../utils/genres";

// Decorative line drawings for the genre tiles, in a 100x100 box.
const MOTIFS: Record<GenreMotifName, ReactNode> = {
  bars: (
    <path
      d="M8 90V56M25 90V26M42 90V46M59 90V12M76 90V38M93 90V62"
      strokeWidth="10"
    />
  ),
  bolt: <path d="M58 4 18 56h28l-8 40 44-56H52z" />,
  grid: (
    <>
      <path d="M8 8h36v36H8zM56 8h36v36H56zM8 56h36v36H8z" />
      <path d="M56 56h36v36H56z" fill="currentColor" />
    </>
  ),
  keys: (
    <>
      <path d="M6 10h88v80H6zM28 10v80M50 10v80M72 10v80" />
      <path d="M22 10h12v46H22zM66 10h12v46H66z" fill="currentColor" />
    </>
  ),
  mic: (
    <path d="M34 8h32v44a16 16 0 0 1-32 0zM18 46a32 32 0 0 0 64 0M50 78v18M34 96h32" />
  ),
  sun: (
    <>
      <circle cx="50" cy="50" r="20" />
      <path d="M50 4v14M50 82v14M4 50h14M82 50h14M18 18l10 10M72 72l10 10M82 18 72 28M28 72 18 82" />
    </>
  ),
  vinyl: (
    <>
      <circle cx="50" cy="50" r="46" />
      <circle cx="50" cy="50" r="33" />
      <circle cx="50" cy="50" r="20" />
      <circle cx="50" cy="50" r="5" fill="currentColor" />
    </>
  ),
  wave: (
    <path d="M2 32c16-26 32-26 48 0s32 26 48 0M2 56c16-26 32-26 48 0s32 26 48 0M2 80c16-26 32-26 48 0s32 26 48 0" />
  ),
};

interface GenreMotifProps {
  name: GenreMotifName;
  className?: string;
}

export const GenreMotif: FC<GenreMotifProps> = ({ name, className }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 100 100"
    fill="none"
    stroke="currentColor"
    strokeWidth="5"
    strokeLinejoin="round"
    strokeLinecap="round"
    className={className}
  >
    {MOTIFS[name]}
  </svg>
);
