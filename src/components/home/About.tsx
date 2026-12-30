import { about, social } from "@/resources";
import styles from "./About.module.css";
import sections from "./Sections.module.css";
import { Milestones } from "./Milestones";
import { CapabilityGrid } from "./CapabilityGrid";

/** What clients can ask for, with specific evidence rather than a career history. */
export function About() {
  const resume = social.find((item) => item.name === "Résumé");

  return (
    <section id="about" className={styles.about} aria-labelledby="about-title">
      <div className={styles.heading}>
        <h2 id="about-title" className={sections.sectionTitle}>{about.label}</h2>
        <p className={styles.intro}>{about.intro}</p>
      </div>
      <CapabilityGrid />
      <Milestones timeline={about.timeline} />
      <div className={styles.closing}>
        <p className={styles.belief}>{about.belief}</p>
        <div className={sections.links}>
          {resume && (
            <a className={styles.resume} href={resume.link}>
              Full résumé <span aria-hidden="true">→</span>
            </a>
          )}
          {about.calendar.display && (
            <a className={sections.textLink} href={about.calendar.link}>Schedule a call</a>
          )}
        </div>
      </div>
    </section>
  );
}
