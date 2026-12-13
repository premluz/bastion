import { SendingScreenMount, isSendingScreenOpen } from './SendingScreenMount';
import { TouchIndicators } from './TouchIndicators';
import { SimulatedKeyboard } from './SimulatedKeyboard';
import { AccountExperience } from './AccountExperience';
import { AssetsHomePage } from './AssetsHomePage';
import { AgentHomePage } from './AgentHomePage';
import { AgentDock } from './AgentDock';
import { GlowDock } from './GlowDock';
import { useGlowHome } from './useGlowHome';
import { useAttentionQueue } from './useAttentionQueue';
import { AttentionSection } from './AttentionSection';
import { DockAlert } from './DockAlert';
import { AttentionOverlays } from './AttentionOverlays';
import { OrbTrigger } from './OrbTrigger';
import { useAgentHome } from './useAgentHome';
import { MoneyPage } from './MoneyPage';
import { CardDetailPage } from './CardDetailPage';
import { CalmHomePage } from './CalmHomePage';
import { useAlertResolution } from './useAlertResolution';
import { ShellOverlays, useAssetDock } from './ShellOverlays';
import { WALLET_CARDS } from './cardData';
import { ConversationModeOverlay } from './ConversationModeOverlay';
import { ComposerModeOverlay } from './ComposerModeOverlay';
import { MobileFrameComposer, MobileFrameComposerActions } from './MobileFrameComposer';
import { MobileFrameDock } from './MobileFrameDock';
import { useExploreNavigation } from './useExploreNavigation';
import { PageTitle } from './PageTitle';
import { useMobileFrame, type MobileFrameProps } from './useMobileFrame';
import { SceneRenderer } from '../../renderer/SceneRenderer';
import { useAutoScrollBottom } from './useAutoScrollBottom';
import { useTranscriptNodes } from './useTranscriptNodes';
import { useSpeechRecognition } from './useSpeechRecognition';
import { useVoiceNarration } from './useVoiceNarration';
import { useScenarioThread } from './useScenarioThread';
import { useAgentAgenda } from './useAgentAgenda';
import { config } from '../../config';
import '../../theme/page-recede.css';
import { useShellBack } from './useShellBack';
import { useAssistantSounds } from './useAssistantSounds';
import { PrototypeNoticeProvider } from './PrototypeNotice';
import { MonolithFamilyContext } from './MonolithFamilyContext';
import { MobileFrameHeader } from './MobileFrameHeader';
import styles from './MobileFrame.module.css';

// Bastion's mobile app shell — the counterpart to Merlin's Frame.tsx, and
// the single story entry point (Shell/MobileFrame) through which every page
// is reached by navigating the TabBar, exactly as Merlin's pages are reached
// inside Shell/Frame rather than as standalone page stories. Navigation state
// is local (useMobileFrame) until ScreenStack/pageStore lands in Phase 3.
export function MobileFrame(props: MobileFrameProps) {
  const state = useMobileFrame(props);
  const thread = useScenarioThread(state);
  const { send } = thread;
  // A final utterance answers whatever is waiting on the user, else it is a new request.
  const speech = useSpeechRecognition(state.mode === 'conversation', (text) => {
    const answer = thread.routeVoice(text);
    if (answer) answer();
    else state.submit(text, 'voice');
  }, async (text) => Boolean(thread.routeVoice(text)) || state.recognizesVoiceScenario(text));
  const voicePlayback = useVoiceNarration(state.mode === 'conversation', thread.narrationTargets, speech);
  const agent = useAgentHome(state, speech, voicePlayback);
  const isAgentHome = props.homeVariant === 'agent';
  // The glow home shares the agent home's page; only its dock and how it opens the assistant differ.
  // The attention home is the glow home with the attention queue in place of the suggestions.
  const isAttentionHome = props.homeVariant === 'attention';
  const isGlowHome = props.homeVariant === 'glow' || isAttentionHome;
  const attention = useAttentionQueue();
  const hasAgentPage = isAgentHome || isGlowHome;
  const glow = useGlowHome(state);
  useAgentAgenda(state, thread.isFinished, config.agent.autoHandover && isAgentHome && agent.isAwake, agent.threadStart);
  useShellBack(state, agent.sleep, isAgentHome);
  // The monolith takes the orb's place in voice mode (its morph is chosen in useMobileFrame).
  const isMonolithVoice = isAttentionHome && props.orbVariant === 'monolith';
  const isRecentHome = isMonolithVoice && props.homeContent === 'recent';
  const startConversationVoice = () => {
    state.openConversation();
    speech.start();
    voicePlayback.playWelcome();
  };
  const explore = useExploreNavigation();
  useAssistantSounds(state.mode, speech.isListening, speech.isSuspended);
  const sendPresentation = props.sendPresentation ?? 'inline';
  const sendingOpen = sendPresentation === 'overlay' && isSendingScreenOpen(send.flows);
  const transcript = useTranscriptNodes(state, thread, sendPresentation, voicePlayback.skip);
  // Home tab (2026-09-12, revised 2026-09-13): renders AssetsHomePage below
  // the SAME shared avatar/search header every other tab uses, rather than
  // a second copy of it — direct feedback clarified the fixed region is
  // just avatar+search, with "All mainnets"/balance/action row scrolling
  // away with the rest of the content, same as any other tab's body. The
  // prior version had AssetsHomePage bring its own duplicate identity row
  // pinned above ITS OWN copy of the balance/actions, which fixed the
  // wrong boundary. .header's own ::after fade (below) already does
  // exactly the soft-scroll-under effect asked for — reused here, not
  // rebuilt a second time inside AssetsHomePage.
  //
  // Depends on the tab alone, never the mode: gating this on mode too
  // unmounted the page the instant the assistant opened, so the recede
  // had nothing left to animate and the content vanished outright
  // instead of scaling and blurring back.
  const isHome = state.activeTab === 'home';
  // Agent home (2026-10-09): voice mode runs in place inside the shell, so
  // neither assistant overlay opens and the page stays live under the dock.
  // Sliding the assistant up from any other page makes that page's contents leave
  // bottom-up, as the home's do (theme/page-recede.css, 2026-10-14, direct feedback).
  const sweepSide = isGlowHome ? { 'data-chat-sweep-side': 'ahead' } : {}; // The page the chat sweep's front cuts away (theme/chat-sweep.css).
  const pageRecede = isGlowHome ? { 'data-glow-page': '', ...sweepSide, ...(glow.isOpen ? { 'data-receded': '', inert: true } : {}) } : {};
  const chromeInert = !hasAgentPage && state.mode !== 'idle';
  const selectedCardData = state.selectedCard && WALLET_CARDS.find((candidate) => candidate.id === state.selectedCard!.id);
  // The monolith's dock carries an open card's way back, and Money's (reached from the home's cards) back home; other docks keep theirs.
  const isMonolithDock = isAttentionHome && props.orbVariant === 'monolith';
  const dock = useAssetDock(isMonolithDock, !isMonolithDock ? undefined : selectedCardData && !state.isCardClosing ? { kind: 'back', label: 'Back to Money', onBack: state.requestCloseCard }
    : state.activeTab === 'assets' ? { kind: 'back', label: 'Back to Home', onBack: () => state.selectTab('home') } : undefined);
  // Pinned to the latest content (2026-09-14, direct feedback: a settled
  // question card rendered below the fold with no way to see it besides
  // scrolling manually). justify-content: flex-end only sets the initial
  // resting position — it never reacts to the container growing taller
  // once mounted, which is exactly when a card/message lands.
  // A scenario item is asked in the assistant as its suggestion (2026-11-04); the others open the sheet. Done once its top-up is sent.
  useAlertResolution(state.messages, thread.topUp.flows, attention.resolve);
  // The tabs dock (2026-11-14) floats the alert above itself (DockAlert); the page keeps only the list.
  const isTabsDock = isMonolithDock && props.dockVariant === 'tabs';
  const attentionSection = <AttentionSection queue={attention} onSuggestion={glow.ask} showQueue={!isTabsDock} showList={!isTabsDock}
    onScenario={(item) => glow.askAlert(item.id)} hasRecent={props.homeContent === 'recent'} onOpenTransactions={state.openMoneyActivity} />;
  const composerScrollRef = useAutoScrollBottom();
  const conversationScrollRef = useAutoScrollBottom();
  return (
    <PrototypeNoticeProvider>
    <MonolithFamilyContext value={isTabsDock ? 'carbon' : undefined}>
    <div className={styles.stage}>
      <div className={styles.phone} data-testid="mobile-shell" data-dock={isTabsDock ? 'tabs' : undefined} data-mode={state.mode} data-home={isAttentionHome ? 'glow' : props.homeVariant ?? 'assets'} data-headerless={isMonolithDock && !isHome ? '' : undefined} data-home-content={props.homeContent}>
        <AccountExperience initialView={props.initialAccountView ?? 'closed'}>{(openAccounts) => (
        <div className={styles.chrome} inert={chromeInert} aria-hidden={chromeInert} data-pane-stage-host="">
          {(isHome || !isMonolithDock) && <MobileFrameHeader isHome={isHome} isMonolithDock={isMonolithDock} isMonolithVoice={isMonolithVoice}
            isRecentHome={isRecentHome} isGlowHome={isGlowHome} hasAgentPage={hasAgentPage} onOpenAccounts={openAccounts} />}
          {/* Independent overlay elements, not .header/.dock pseudo-elements
              (2026-09-14, direct feedback: header painted under its own
              shadow, and the bottom shadow sat at the dock's own edge
              instead of the page's true bottom) — see MobileFrame.module.css
              for the full reasoning. Sit in .chrome directly, between the
              page and the header/dock's own z-index. */}
          <div className={styles.topFade} aria-hidden="true" />
          {isHome ? (
            <main key="home" className={styles.page} aria-label="Home" tabIndex={0} {...sweepSide}>
              {isMonolithDock ? <CalmHomePage onSelectMoney={state.openMoney} onSelectSaving={state.openSaving} onSelectInvestments={state.openInvestments} isReceding={glow.isOpen} isCovered={attention.topUp.coversHome}
                attention={attentionSection} variant={props.homeContent ?? 'insights'} hasTexture={isTabsDock && config.home.texture} layout={props.homeLayout ?? 'cards'} onSuggestion={glow.ask} />
                : hasAgentPage ? <AgentHomePage onSelectMoney={state.openMoney} onSelectInvestments={state.openInvestments}
                onSuggestion={isGlowHome ? glow.ask : agent.ask} isReceding={isAgentHome ? agent.isWorking : glow.isOpen} heroBleed={isGlowHome}
                {...(isAttentionHome ? { attention: attentionSection } : {})} />
                : <AssetsHomePage onSelectMoney={state.openMoney} onSelectInvestments={state.openInvestments} />}
            </main>
          ) : state.activeTab === 'assets' ? (
            <main key="assets" className={styles.page} aria-label="Wallet" tabIndex={0} {...pageRecede}>
              <MoneyPage tab={state.walletTab} onTabChange={state.setWalletTab} onCardOpen={state.openCard} showTabSwitch={!isGlowHome} hasTitle={isTabsDock} isActivityFocused={state.isActivityFocused} />
            </main>
          ) : state.activeTab === 'markets' ? (
            <main key="markets" className={styles.page} aria-label="Explore" tabIndex={0} onClick={explore.onClick} data-scene-page {...pageRecede}>
              {isTabsDock && <div className={styles.pageTitle}><PageTitle title="Explore" /></div>}
              <SceneRenderer scene={explore.scene} />
            </main>
          ) : (
            <main className={styles.content} aria-label="Preview transcript" tabIndex={0}>{transcript}</main>
          )}
          <div className={styles.bottomFade} aria-hidden="true" />
          {isGlowHome ? <GlowDock state={state} onOpen={glow.open} onClose={glow.close} isWorking={glow.isWorking} threadRef={composerScrollRef} onSuggestion={glow.ask} orb={isAttentionHome ? 'none' : 'plasma'}
            landingMonolith={isMonolithDock} menuVariant={props.menuVariant ?? 'panel'} navVariant={isTabsDock ? 'tabs' : 'menu'}
            {...(isTabsDock && isHome ? { alert: <DockAlert queue={attention} onScenario={(item) => (config.attention.scenarioOpens === 'chat' ? glow.askAlert(item.id) : attention.topUp.start(item))} /> } : {})}
            monolithWorking={attention.tasks.length > 0 || glow.isWorking || attention.topUp.isUnderway}
            dockContext={dock}
            {...(isAttentionHome ? { trailing: <OrbTrigger onOpen={glow.open} variant={props.orbVariant ?? 'plasma'} working={attention.tasks.length > 0 || glow.isWorking} /> } : {})}
            thread={transcript.slice(glow.threadStart)} composer={<MobileFrameComposer isActionsOutside state={state} onVoiceStart={startConversationVoice} voiceSupported={speech.supported} />}
            composerActions={<MobileFrameComposerActions state={state} onVoiceStart={startConversationVoice} voiceSupported={speech.supported} />} />
            : isAgentHome ? <AgentDock isAwake={agent.isAwake} activeTab={state.activeTab} onWake={agent.wake} onSleep={agent.sleep}
              onNavigate={state.selectTab} thread={transcript.slice(agent.threadStart)} isWorking={agent.isWorking} caption={agent.caption}
              activity={agent.activity} speaking={voicePlayback.isSpeaking} threadRef={conversationScrollRef} orbRef={state.assistantRef} />
              : <MobileFrameDock state={state} variant={props.navigationVariant ?? 'pill'} />}
          {selectedCardData && <CardDetailPage card={selectedCardData} sourceRect={state.selectedCard!.sourceRect} isClosing={state.isCardClosing}
            onCloseRequest={state.requestCloseCard} onClose={state.closeCard} isBackInDock={isMonolithDock} />}
          <ShellOverlays isBackInDock={isMonolithDock} />
          </div> )}</AccountExperience>
        {/* Over the whole phone, glow dock included: the chrome stops short of the bottom edge. */}
        <AttentionOverlays queue={attention} />
      </div>
      <ComposerModeOverlay isOpen={state.mode === 'composer' && !isGlowHome} onClose={state.closeComposer} scrollRef={composerScrollRef} isReceded={sendingOpen}
        composer={isGlowHome ? null : <MobileFrameComposer state={state} onVoiceStart={startConversationVoice} voiceSupported={speech.supported} />}>
        {isGlowHome ? null : transcript}
      </ComposerModeOverlay>
      <ConversationModeOverlay isOpen={state.mode === 'conversation' && !isAgentHome} onClose={state.closeConversation} sharedOrb={props.navigationVariant === 'classic'}
        scrollRef={conversationScrollRef} isReceded={sendingOpen} speech={speech} audioError={voicePlayback.error}
        assistantSpeaking={voicePlayback.isSpeaking} orbVariant={isGlowHome ? 'unbounded' : 'bounded'}
        monolith={isMonolithVoice}>
        {transcript}
      </ConversationModeOverlay>
      {sendPresentation === 'overlay' && <SendingScreenMount flows={send.flows} dispatch={send.dispatch} />}
      <SimulatedKeyboard />
      <TouchIndicators />
    </div>
    </MonolithFamilyContext>
    </PrototypeNoticeProvider>
  );
}
