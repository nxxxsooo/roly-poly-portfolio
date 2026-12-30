import type { IconType } from "react-icons";
import { FaGithub, FaLinkedin } from "react-icons/fa6";
import { HiEnvelope, HiOutlineRss } from "react-icons/hi2";

const library = {
  email: HiEnvelope,
  github: FaGithub,
  linkedin: FaLinkedin,
  rss: HiOutlineRss,
} satisfies Record<string, IconType>;

export const iconLibrary = library;
export type IconName = keyof typeof library;
