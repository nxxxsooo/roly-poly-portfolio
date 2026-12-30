import { about } from "@/resources";
import { ComparisonArt, ConversationIcon, FlowArt, SignInArt, StatEllipse, WorkflowIcon } from "./CapabilityArt";
import sections from "./Sections.module.css";
import styles from "./CapabilityGrid.module.css";

/** Static SVG and normal document flow: no chart library, animation runtime, or invented metrics. */
export function CapabilityGrid() {
  const [access, connected, demo, quality] = about.capabilities;
  return (
    <div id="capability-grid" className={styles.grid}>
      <article className={`${styles.card} ${styles.statCard}`} data-capability="demo">
        <div className={styles.stat}>
          <StatEllipse className={styles.ellipse} />
          <span className={styles.statValue}>{demo.stat}</span>
        </div>
        <p className={styles.statCaption}>{demo.proof}</p>
        <h3 className={styles.title}>{demo.title}</h3>
        <p className={styles.copy}>{demo.description}</p>
      </article>
      <article className={`${styles.card} ${styles.centreCard}`} data-capability="access">
        <div className={styles.orb}><SignInArt className={styles.signIn} /></div>
        <h3 className={styles.title}>{access.title}</h3>
        <p className={styles.copy}>{access.description}<span className={styles.evidence}>{access.proof}</span></p>
      </article>
      <article className={`${styles.card} ${styles.centreCard}`} data-capability="quality">
        <ComparisonArt className={styles.comparison} />
        <h3 className={styles.title}>{quality.title}</h3>
        <p className={styles.copy}>{quality.description}<span className={styles.evidence}>{quality.proof}</span></p>
      </article>
      <article className={`${styles.card} ${styles.splitCard}`} data-capability="connected">
        <div className={styles.splitCopy}>
          <div className={styles.iconRing}><WorkflowIcon className={styles.icon} /></div>
          <div className={styles.splitText}>
            <h3 className={styles.title}>{connected.title}</h3>
            <p className={styles.copy}>{connected.description}<span className={styles.evidence}>{connected.proof}</span></p>
          </div>
        </div>
        <div className={styles.visual} aria-hidden="true">
          <div className={styles.panel}>
            <div className={styles.windowDots}><i /><i /><i /></div>
            <FlowArt className={styles.flow} />
          </div>
        </div>
      </article>
      <article className={`${styles.card} ${styles.splitCard}`} data-capability="engagements">
        <div className={styles.splitCopy}>
          <div className={styles.iconRing}><ConversationIcon className={styles.icon} /></div>
          <div className={styles.splitText}>
            <h3 className={styles.title}>{about.engagements.title}</h3>
            <p className={styles.copy}>{about.engagements.description}</p>
            <a className={`${sections.textLink} ${styles.services}`} href={about.engagements.link}>
              {about.engagements.linkLabel} <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
        <div className={`${styles.visual} ${styles.engagementVisual}`} aria-hidden="true">
          <div className={styles.chips}>
            {about.engagements.types.map((type) => (
              <div className={styles.chipRow} key={type}>
                <span className={styles.chipDot} />
                <span className={styles.chip} data-engagement-chip="">{type}</span>
              </div>
            ))}
          </div>
        </div>
      </article>
    </div>
  );
}
