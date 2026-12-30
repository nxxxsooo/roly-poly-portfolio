import Link from "next/link";

import { ButtonLink } from "@/design/Button";
import { about, home, person } from "@/resources";

import styles from "./Hero.module.css";
import { HeroStage } from "./HeroStage";
import type { Entry } from "./ProjectEntry";

type HeroProps = {
  /** The current Home project, shown in the badge. */
  currentCase?: Entry;
};

/** Server-rendered hero. Text and actions work without the 3D layer. */
export function Hero({ currentCase }: HeroProps) {
  const role = person.role.split("\n").join(" · ");

  return (
    <section className={styles.hero} aria-labelledby="home-title">
      <HeroStage />
      <div className={styles.content}>
        {currentCase && (
          <Link className={styles.badge} href={home.featured.href} data-keepout="" data-site-event="project_open" data-site-method={`home-current-${currentCase.slug}`}>
            <span>Current case</span>
            <span className={styles.badgeDivider} aria-hidden="true" />
            <span>{currentCase.metadata.title}</span>
          </Link>
        )}
        <h1 id="home-title" className={styles.title} data-keepout="">
          {home.headline}
        </h1>
        <p className={styles.role} data-keepout="">
          {role}
        </p>
        <p className={styles.lede} data-keepout="">
          {home.subline}
        </p>
        <div className={styles.actions} data-keepout="">
          <ButtonLink variant="primary" href={home.primary.href}>
            {home.primary.label}
          </ButtonLink>
          <ButtonLink href={about.path}>{about.label}</ButtonLink>
          <ButtonLink href="#projects">Projects</ButtonLink>
        </div>
      </div>
    </section>
  );
}
