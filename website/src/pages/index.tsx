import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';

import styles from './index.module.css';

const highlights = [
  {
    title: 'Offline sessions that feel stable',
    body: 'Restore the last good auth snapshot so readers can keep moving through their notes even when the network drops out.',
  },
  {
    title: 'Magic links that stop being noisy',
    body: 'Listen only when a callback is actually pending, fingerprint stale links, and surface expired-link messages with calmer copy.',
  },
  {
    title: 'Native-safe persistence',
    body: 'Use SecureStore on device, chunk oversized payloads, and keep biometrics as a clean local gate on top of provider auth.',
  },
];

const notebookUseCases = [
  {
    title: 'For note apps used on weak networks',
    body: 'The auth layer stays readable and predictable when the connection changes under the user.',
  },
  {
    title: 'For email-link flows on mobile',
    body: 'Returning from email shows a clear processing state instead of leaving the person wondering if anything happened.',
  },
  {
    title: 'For apps that start with Supabase today',
    body: 'The provider contract keeps room for another backend later without rewriting the React auth surface.',
  },
];

const packageBoundaries = [
  {
    title: 'What the package owns',
    items: [
      'session bootstrap and snapshot restore',
      'deep-link intake and stale-link suppression',
      'friendly expired-link messaging',
      'network-aware reconnect refresh',
      'optional biometric gating',
    ],
  },
  {
    title: 'What the app still controls',
    items: [
      'your auth screens and product copy',
      'your scheme and redirect URL',
      'where the linking bridge is mounted',
      'how offline state appears in the UI',
      'what notebook metadata belongs to your users',
    ],
  },
];

export default function Home(): JSX.Element {
  return (
    <Layout
      title="offline-auth"
      description="Offline-first auth primitives for Expo apps with resilient deep-link handling, secure persistence, and calmer mobile auth UX."
    >
      <header className={styles.heroSection}>
        <div className="container">
          <div className={styles.heroGrid}>
            <section className={styles.heroPanel}>
              <div className={styles.kickerRow}>
                <span className={styles.kicker}>Greenroom Auth Notes</span>
                <span className={styles.statusPill}>Expo-ready</span>
              </div>

              <h1 className={styles.title}>
                A calmer offline auth foundation for notebook apps.
              </h1>

              <p className={styles.subtitle}>
                offline-auth gives Expo apps a typed auth provider, secure persistence,
                resilient deep-link handling, reconnect-aware refresh, and a cleaner way
                to keep the user inside their notes.
              </p>

              <div className={styles.chipRow}>
                <span className={styles.chip}>offline snapshots</span>
                <span className={styles.chip}>auth-link lifecycle</span>
                <span className={styles.chip}>biometric gate</span>
                <span className={styles.chip}>Supabase first</span>
              </div>

              <div className={styles.actions}>
                <Link className="button button--primary button--lg" to="/docs">
                  Open the docs
                </Link>
                <Link className="button button--secondary button--lg" to="/docs/quickstart">
                  Quickstart
                </Link>
              </div>
            </section>

            <section className={styles.previewPanel}>
              <div className={styles.noteCard}>
                <p className={styles.cardLabel}>Notebook app flow</p>
                <pre className={styles.snippet}>
                  <code>{`const auth = useOfflineAuth();

if (auth.isProcessingLink) {
  return <SigningInScreen title="Opening your notebook" />;
}

if (auth.network.isOnline === false && auth.isUsingOfflineSnapshot) {
  return <OfflineBanner message="Your notes are still here." />;
}`}</code>
                </pre>
              </div>

              <div className={styles.stackRow}>
                <article className={styles.floatingCard}>
                  <p className={styles.cardLabel}>Current state</p>
                  <p className={styles.cardValue}>`isAwaitingAuthLink` + `isProcessingLink`</p>
                  <p className={styles.cardCopy}>
                    Enough state to show a real transition instead of leaving the screen unchanged.
                  </p>
                </article>

                <article className={styles.floatingCard}>
                  <p className={styles.cardLabel}>Storage layer</p>
                  <p className={styles.cardValue}>SecureStore + chunking</p>
                  <p className={styles.cardCopy}>
                    Native persistence stays safer and avoids oversized payload warnings.
                  </p>
                </article>
              </div>
            </section>
          </div>
        </div>
      </header>

      <main>
        <section className={styles.featureSection}>
          <div className="container">
            <div className={styles.sectionHeader}>
              <p className={styles.sectionEyebrow}>Why teams keep this layer</p>
              <h2>It makes mobile auth feel less fragile.</h2>
            </div>

            <div className={styles.featureGrid}>
              {highlights.map((highlight) => (
                <article key={highlight.title} className={styles.featureCard}>
                  <h3>{highlight.title}</h3>
                  <p>{highlight.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.useCaseSection}>
          <div className="container">
            <div className={styles.useCaseGrid}>
              {notebookUseCases.map((useCase) => (
                <article key={useCase.title} className={styles.useCaseCard}>
                  <h3>{useCase.title}</h3>
                  <p>{useCase.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.boundarySection}>
          <div className="container">
            <div className={styles.boundaryGrid}>
              {packageBoundaries.map((boundary) => (
                <article key={boundary.title} className={styles.boundaryCard}>
                  <p className={styles.cardLabel}>{boundary.title}</p>
                  <ul className={styles.boundaryList}>
                    {boundary.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
