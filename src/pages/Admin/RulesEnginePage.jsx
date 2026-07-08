/**
 * Detection Rules · managers/admins tune the rules that drive risk scoring.
 * Toggling or editing a rule re-scores every transaction live (see DataContext).
 */
import { SlidersHorizontal, RotateCcw, Activity, AlertTriangle, ShieldAlert } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import StatCard   from '../../components/ui/StatCard';
import Card       from '../../components/ui/Card';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import styles from './RulesEnginePage.module.css';

const SEVERITY = {
  critical: { label: 'Critical', var: 'critical' },
  high:     { label: 'High',     var: 'danger' },
  medium:   { label: 'Medium',   var: 'warning' },
  low:      { label: 'Low',      var: 'success' },
};

// Which rule types expose an editable numeric parameter
const PARAM_LABEL = {
  amount_threshold: 'Threshold (BHD)',
  structuring:      'Reporting limit (BHD)',
  off_hours:        'Before hour (0–23)',
};

export default function RulesEnginePage() {
  const { rules, toggleRule, updateRule, resetRules, ruleMatchCount, transactions, stats } = useData();
  const { currentUser } = useAuth();
  const actor = currentUser?.name || 'Admin';

  const activeCount   = rules.filter(r => r.enabled).length;
  const flaggedCount  = transactions.filter(t => ['high', 'critical'].includes(t.riskLevel)).length;
  const criticalCount = transactions.filter(t => t.riskLevel === 'critical').length;

  return (
    <div className={styles.page}>
      <PageHeader
        title="Detection Rules"
        subtitle="قواعد الكشف · Tune the engine · changes re-score every transaction instantly"
        actions={
          <button className={styles.resetBtn} onClick={() => resetRules(actor)}>
            <RotateCcw size={15} /> Reset to defaults
          </button>
        }
      />

      {/* Live summary · moves as you toggle rules */}
      <div className={styles.summary}>
        <StatCard label="Active Rules"        value={`${activeCount} / ${rules.length}`} icon={SlidersHorizontal} color="#0f6b63" />
        <StatCard label="Flagged (High+Crit)" value={flaggedCount}  icon={AlertTriangle} color="#8c2033" subtitle={`of ${transactions.length} txns`} />
        <StatCard label="Critical"            value={criticalCount} icon={ShieldAlert}   color="#4a1d63" />
        <StatCard label="Avg Risk Score"      value={stats.avgRisk} icon={Activity}      color="#157a45" subtitle="rule-driven" />
      </div>

      <Card title="Rule Library" subtitle="Enable, disable, and tune detection logic" bodyNoPad>
        <div className={styles.list}>
          {rules.map(rule => {
            const sev = SEVERITY[rule.severity] || SEVERITY.medium;
            const matches = ruleMatchCount(rule);
            return (
              <div key={rule.id} className={`${styles.rule} ${rule.enabled ? '' : styles.disabled}`}>
                <div className={styles.ruleMain}>
                  <div className={styles.ruleTitleRow}>
                    <span className={styles.ruleName}>{rule.name}</span>
                    {rule.ar && <span className={styles.ruleAr}>{rule.ar}</span>}
                    <span
                      className={styles.sevBadge}
                      style={{ background: `var(--${sev.var}-soft)`, color: `var(--${sev.var}-strong)` }}
                    >
                      {sev.label}
                    </span>
                  </div>
                  <p className={styles.ruleDesc}>{rule.description}</p>
                  <div className={styles.ruleMeta}>
                    <span className={styles.matchPill}>
                      Matches <strong>{matches}</strong> / {transactions.length}
                    </span>
                    <span className={styles.weightNote}>+{rule.weight} risk pts when triggered</span>
                  </div>
                </div>

                <div className={styles.ruleControls}>
                  {/* Editable weight */}
                  <label className={styles.numField}>
                    <span>Weight</span>
                    <input
                      type="number" min="0" max="100"
                      value={rule.weight}
                      onChange={e => updateRule(rule.id, { weight: Math.max(0, Math.min(100, +e.target.value || 0)) })}
                    />
                  </label>

                  {/* Editable param, when applicable */}
                  {PARAM_LABEL[rule.type] && (
                    <label className={styles.numField}>
                      <span>{PARAM_LABEL[rule.type]}</span>
                      <input
                        type="number" min="0"
                        value={rule.param ?? 0}
                        onChange={e => updateRule(rule.id, { param: Math.max(0, +e.target.value || 0) })}
                      />
                    </label>
                  )}

                  {/* Enable toggle */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.enabled}
                    className={`${styles.toggle} ${rule.enabled ? styles.toggleOn : ''}`}
                    onClick={() => toggleRule(rule, actor)}
                    title={rule.enabled ? 'Disable rule' : 'Enable rule'}
                  >
                    <span className={styles.toggleThumb} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
