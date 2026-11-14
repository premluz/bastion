import { Button } from '@astryxdesign/core/Button';
import { Collapsible } from '@astryxdesign/core/Collapsible';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Switch } from '@astryxdesign/core/Switch';
import { Selector } from '@astryxdesign/core/Selector';
import { MODE_LABELS, MOMENT_LABELS, STYLE_LABELS, STYLES, type IntelligenceMode, type MonolithMoment, type MotionStyle } from '@bastion/monolith';
import { monolithHandle } from '../../state/monolithRef';
import { useStudio, type GlowMode } from '../../state/studioStore';
import styles from '../overlay.module.css';
import { ParamSlider } from '../ParamSlider';
import { percent, SectionTitle } from './SectionTitle';

const MODE_OPTIONS = (Object.keys(MODE_LABELS) as IntelligenceMode[]).map((value) => ({ value, label: MODE_LABELS[value] }));
const isMode = (value: string): value is IntelligenceMode => value in MODE_LABELS;
const MOMENTS = Object.keys(MOMENT_LABELS) as MonolithMoment[];

const STYLE_OPTIONS = (Object.keys(STYLES) as MotionStyle[]).map((value) => ({ value, label: STYLE_LABELS[value] }));
const isStyle = (value: string): value is MotionStyle => value in STYLES;

const GLOW_MODES: readonly { value: GlowMode; label: string }[] = [
  { value: 'contained', label: 'Contained' },
  { value: 'incandescent', label: 'Incandescent' },
];

const isGlowMode = (value: string): value is GlowMode => GLOW_MODES.some((m) => m.value === value);

export function IntelligenceSection() {
  const m = useStudio((s) => s.material);
  const setMaterial = useStudio((s) => s.setMaterial);
  const intel = useStudio((s) => s.intelligence);
  const setIntel = useStudio((s) => s.setIntelligence);
  const resetLight = useStudio((s) => s.resetLight);
  const setMode = useStudio((s) => s.setMode);

  return (
    <Collapsible trigger={<SectionTitle title="Internal intelligence" />} defaultIsOpen>
      <div className={styles.controls}>
        <Selector
          label="State"
          size="sm"
          options={MODE_OPTIONS}
          value={intel.mode}
          onChange={(value) => {
            if (isMode(value)) setMode(value);
          }}
        />
        <div className={styles.buttonRow}>
          {MOMENTS.map((moment) => (
            <Button key={moment} label={MOMENT_LABELS[moment]} variant="secondary" size="sm" onClick={() => monolithHandle().play(moment)} />
          ))}
        </div>
        <ParamSlider label="Outer glow" value={m.halo} min={0} max={1} step={0.01} format={percent} onChange={(halo) => setMaterial({ halo })} />
        <ParamSlider label="Cut illumination" value={m.cutLight} min={0} max={1} step={0.01} format={percent} onChange={(cutLight) => setMaterial({ cutLight })} />
        <ParamSlider label="Inner surface glow" value={m.innerWallGlow} min={0} max={1} step={0.01} format={percent} onChange={(innerWallGlow) => setMaterial({ innerWallGlow })} />
        <Collapsible trigger={<SectionTitle title="Advanced light" />} defaultIsOpen={false}>
          <div className={styles.controls}>
            <ParamSlider label="Intelligence activity" value={intel.activity} min={0} max={1} step={0.01} format={percent} onChange={(activity) => setIntel({ activity })} />
            <ParamSlider label="Notification strength" value={intel.impulse} min={0} max={1} step={0.01} format={percent} onChange={(impulse) => setIntel({ impulse })} />
            <Switch label="Pause intelligence" value={intel.paused} onChange={(paused) => setIntel({ paused })} labelSpacing="spread" />
            <Selector
              label="Movement"
              size="sm"
              options={STYLE_OPTIONS}
              value={intel.style}
              onChange={(value) => {
                if (isStyle(value)) setIntel({ style: value });
              }}
            />
            <SegmentedControl
              label="Glow character"
              size="sm"
              layout="fill"
              value={m.glowMode}
              onChange={(value) => {
                if (isGlowMode(value)) setMaterial({ glowMode: value });
              }}
            >
              {GLOW_MODES.map((mode) => (
                <SegmentedControlItem key={mode.value} value={mode.value} label={mode.label} />
              ))}
            </SegmentedControl>
            {m.glowMode === 'incandescent' && (
              <ParamSlider label="Incandescence" value={m.incandescence} min={0} max={1} step={0.01} format={percent} onChange={(incandescence) => setMaterial({ incandescence })} />
            )}
            <ParamSlider label="Core intensity" value={m.core} min={0} max={1} step={0.01} format={percent} onChange={(core) => setMaterial({ core })} />
            <ParamSlider label="Exterior spill" value={m.spill} min={0} max={1} step={0.01} format={percent} onChange={(spill) => setMaterial({ spill })} />
            <ParamSlider label="Body illumination" value={m.bodyLight} min={0} max={1} step={0.01} format={percent} onChange={(bodyLight) => setMaterial({ bodyLight })} />
            <ParamSlider label="Diffusion radius" value={m.diffusion} min={0} max={1} step={0.01} format={percent} onChange={(diffusion) => setMaterial({ diffusion })} />
            <ParamSlider label="Absorption" value={m.absorption} min={0} max={1} step={0.01} format={percent} onChange={(absorption) => setMaterial({ absorption })} />
            <ParamSlider label="Glow falloff" value={m.falloff} min={0.8} max={3} step={0.05} onChange={(falloff) => setMaterial({ falloff })} />
            <ParamSlider label="Flow speed" value={intel.flowSpeed} min={0} max={1} step={0.01} format={percent} onChange={(flowSpeed) => setIntel({ flowSpeed })} />
          </div>
        </Collapsible>
        <Button label="Reset light" variant="secondary" size="sm" onClick={resetLight} />
      </div>
    </Collapsible>
  );
}
