/**
 * SplashScreen · branded onboarding shown while the app boots.
 * Navy gradient, pulsing shield mark, and an indeterminate progress line.
 */
import { ShieldCheck } from 'lucide-react';
import styles from './SplashScreen.module.css';

export default function SplashScreen({ fading }) {
  return (
    <div className={`${styles.splash} ${fading ? styles.fading : ''}`} role="status" aria-live="polite">
      <div className={styles.center}>
        <div className={styles.markWrap}>
          <span className={styles.ring} />
          <span className={styles.ring} style={{ animationDelay: '0.6s' }} />
          <div className={styles.mark}>
            <ShieldCheck size={40} strokeWidth={2.2} />
          </div>
        </div>

        <div className={styles.brandBlock}>
          <h1 className={styles.brand}>FraudGuard</h1>
          <p className={styles.brandAr}>درع الحماية المصرفية</p>
        </div>

        <p className={styles.tagline}>Securing Bahrain&apos;s transactions · حماية معاملات البحرين</p>

        <div className={styles.track}><span className={styles.bar} /></div>
        <p className={styles.loading}>Initializing secure session…</p>
      </div>

      <div className={styles.footer}>
        <span>Manama, Kingdom of Bahrain</span>
        <span className={styles.dot} />
        <span>PCI-DSS · ISO 27001</span>
      </div>
    </div>
  );
}
