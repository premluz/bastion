import { Button } from '@astryxdesign/core/Button';
import { useRef, type ChangeEvent } from 'react';
import { downloadDataUrl, downloadText, exportName } from '../scene/export/download';
import { monolithHandle } from '../state/monolithRef';
import { applyStudioSettingsJson, serializeStudioSettings } from '../state/settingsFile';
import { useStudio } from '../state/studioStore';
import { usePage } from '../routing';
import styles from './overlay.module.css';

export function ExportControls() {
  const page = usePage();
  const variant = useStudio((s) => s.variant);
  const appearance = useStudio((s) => s.appearance);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const nameParts = page === 'monolith' || page === 'assembly' ? [page, variant, appearance] : [page, appearance];

  const handleImportChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const text = await file.text();
    applyStudioSettingsJson(text);
  };

  return (
    <div className={`${styles.panel} ${styles.headerGroup}`}>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        aria-label="Import settings file"
        className={styles.fileInput}
        onChange={handleImportChange}
      />
      <Button
        label="Import settings"
        variant="ghost"
        size="sm"
        clickAction={() => fileInputRef.current?.click()}
      />
      <Button
        label="Export settings"
        variant="ghost"
        size="sm"
        clickAction={() => downloadText(serializeStudioSettings(page), exportName([...nameParts, 'settings'], 'json'), 'application/json')}
      />
      <Button
        label="Export PNG"
        variant="ghost"
        size="sm"
        clickAction={async () => downloadDataUrl(await monolithHandle().exportPng(), exportName(nameParts, 'png'))}
      />
      <Button
        label="Export SVG"
        variant="ghost"
        size="sm"
        clickAction={async () => downloadText(await monolithHandle().exportSvg(), exportName(nameParts, 'svg'), 'image/svg+xml')}
      />
    </div>
  );
}
