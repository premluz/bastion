import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import { ROOT_DOCK, type DockContext } from './dockContext';
import { MonolithActionMenu } from './MonolithActionMenu';
import { MonolithNavMenu } from './MonolithNavMenu';
import { MonolithTabs } from './MonolithTabs';
import { useExitAnimation } from './useExitAnimation';
import type { MonolithMenuVariant } from './MonolithMenuIcon';
import type { TabDestination } from './TabBar';
import type { WalletTab } from './MoneyPage';
import agentStyles from './AgentDock.module.css';
import pillStyles from './PillNavigation.module.css';
import '../../theme/dock-context.css';
import styles from './MonolithNavigation.module.css';

interface MonolithNavigationProps {
  activeTab: TabDestination;
  walletTab: WalletTab;
  onNavigate: (tab: TabDestination) => void;
  onMoney: () => void;
  onInvestments: () => void;
  onOpen: () => void;
  isComposerOpen: boolean;
  working: boolean;
  /** What the dock offers: the navigation, or a page's way back (dockContext.ts). */
  context?: DockContext;
  /** How the dock's two menus open: on a glass pane, or as a stack of round buttons (MonolithMenuIcon). */
  menuVariant?: MonolithMenuVariant;
  /** 'menu': one button opening the menu. 'tabs' (2026-11-14, direct request): Home and Explore on a pill (MonolithTabs). */
  navVariant?: MonolithNavVariant;
}

export type MonolithNavVariant = 'menu' | 'tabs';

// The menu, the cube and the + (2026-10-29), or, while a page has the dock (2026-10-30), that page's way back. The way
// back takes the menu's own place, bottom left: the button stays where it is and only its icon changes, while the cube
// and the + leave around it (theme/dock-context.css). Both states stay mounted, so either way the swap is live motion.
export function MonolithNavigation({ activeTab, walletTab, onNavigate, onMoney, onInvestments, onOpen, isComposerOpen, working, context = ROOT_DOCK, menuVariant = 'panel', navVariant = 'menu' }: MonolithNavigationProps) {
  const [navOpen, setNavOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  // Closing plays out before the menu goes (2026-11-07, direct feedback: the scrim and the items leave as nicely as they
  // came): the items leave in reverse and the scrim fades, and the scrim's fade settling closes the menu for real.
  const [isClosing, setIsClosing] = useState(false);
  const isMenuOpen = navOpen || actionsOpen;
  const close = () => { if (isMenuOpen) setIsClosing(true); };
  // The X tap reaches the popover as a dismissal and then a toggle back open; a menu still showing (open or leaving) is
  // never opened again by it, or its exit restarts as an entrance.
  const openMenu = (menu: 'nav' | 'actions') => {
    if (menu === 'nav' ? navOpen : actionsOpen) return;
    setIsClosing(false);
    setNavOpen(menu === 'nav');
    setActionsOpen(menu === 'actions');
  };
  const finishClose = () => { setNavOpen(false); setActionsOpen(false); setIsClosing(false); };
  const scrim = useRef<HTMLButtonElement>(null);
  useExitAnimation(scrim, isClosing, finishClose);
  const isRoot = context.kind === 'root';
  // A page that fills the + keeps it in place (dockContext.ts); every other page's way back sends it away with the cube.
  const menuActions = context.kind === 'back' ? context.menuActions : undefined;
  const hasPlus = isRoot || menuActions !== undefined;
  // A page's actions stay drawn while they leave (the page has already handed the dock back), so they go with the arrow.
  const [actions, setActions] = useState<ReactNode>(null);
  const contextActions = context.kind === 'back' ? context.actions : undefined;
  useEffect(() => { if (contextActions) setActions(contextActions); }, [contextActions]);
  // Once they have left they go for real, so the last page's actions do not linger, inert, for the rest of the session.
  const actionsRef = useRef<HTMLDivElement>(null);
  useExitAnimation(actionsRef, !contextActions && actions !== null, () => setActions(null));
  useEffect(() => {
    if (isComposerOpen || !hasPlus) { setNavOpen(false); setActionsOpen(false); setIsClosing(false); }
  }, [isComposerOpen, hasPlus]);
  return <>
    {isMenuOpen && <button ref={scrim} type="button" className={styles.scrim} aria-label="Close menu backdrop" tabIndex={-1}
      data-testid="monolith-menu-scrim" data-variant={menuVariant} data-closing={isClosing ? '' : undefined}
      data-over-page={isRoot ? undefined : ''} onClick={close} />}
    <div className={`${agentStyles.dock} ${styles.dock}`} data-menu-open={isMenuOpen} data-composer-open={isComposerOpen}
      data-dock-context={context.kind} data-nav-variant={navVariant} data-keeps-plus={menuActions ? '' : undefined}>
      <div className={`${pillStyles.root} ${agentStyles.row} ${styles.row}`} data-open={actionsOpen} data-testid="monolith-navigation">
        <div className={styles.lead}>
          <span className={styles.menu} inert={!isRoot}>
            {navVariant === 'tabs' ? <MonolithTabs activeTab={activeTab} onNavigate={onNavigate} />
              : <MonolithNavMenu activeTab={activeTab} walletTab={walletTab} onNavigate={onNavigate} onMoney={onMoney} onInvestments={onInvestments} isOpen={navOpen}
              onOpenChange={(open) => (open ? openMenu('nav') : close())}
              className={`${agentStyles.navToggle} ${styles.button}`} variant={menuVariant} isClosing={isClosing && navOpen} />}
          </span>
          <span className={styles.back} inert={context.kind !== 'back'}>
            <IconButton label={context.kind === 'back' ? context.label : 'Back'} variant="ghost" className={styles.backButton}
              icon={<Icon icon={ArrowLeftIcon} size="lg" />} {...(context.kind === 'back' ? { onClick: context.onBack } : {})} />
          </span>
        </div>
        <div className={`${agentStyles.center} ${styles.leaves}`} inert={!isRoot} data-leave-order="2">
          <button type="button" className={`${agentStyles.orb} ${styles.slot}`} aria-label="Open assistant"
            data-dock-cube="" data-cube-working={working} onClick={onOpen} />
        </div>
        <div ref={actionsRef} className={styles.contextActions} inert={!contextActions}>{actions}</div>
        <span className={styles.leaves} inert={!hasPlus} data-leave-order="1" data-stays={menuActions ? '' : undefined}>
          <MonolithActionMenu isOpen={actionsOpen} actions={menuActions}
            onOpenChange={(open) => (open ? openMenu('actions') : close())}
            className={`${agentStyles.plusToggle} ${styles.button}`} variant={menuVariant} isClosing={isClosing && actionsOpen} />
        </span>
      </div>
    </div>
  </>;
}
