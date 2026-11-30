import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
const ClearWalk = lazy(() => import('./game/ClearWalk')); // dev preview only (scene=walk): pulls the board generator in
const HeroScene = lazy(() => import('./game/HeroScene'));
const LayoutScene = lazy(() => import('./game/LayoutScene')); // FEATURES #36 mockup // dev preview only (scene=heroes): the 10 team characters idling + walking
import { APP_NAME, caById, ITEM_DEFS, newRivalEntries, type ActiveEffect, type FeedEntry, type Me, type MeResponse, type Rarity, type TeamView } from '@runecrawl/shared';
import { AdminPage } from './admin/AdminPage';
import { ClaimsPage, CLAIMS_PREVIEW } from './admin/ClaimsPage';
import { LoginScreen, type LoginPage } from './login/LoginScreen';
import { Toast } from './game/Feed';
import { Hotbar } from './game/Hotbar';
import { ContractCard, HudSide, TaskPlaque, useHudScale } from './game/Hud';
import { ClaimButton, ClaimModal, localDay, type ClaimInput } from './game/ClaimModal';
import { ActiveEffectsCard } from './game/TeamPanel';
import { TeamLegend } from './game/TeamLegend';
import { ItemLog } from './game/ItemLog';
import { EventCard, RulesModal } from './game/EventCard';
import { hereAction } from './game/hud';
import { BLOCK_COLOR, feedFx, GATE_MS, type BoardFx } from './game/boardFx';
/** sys-15b: a Null Shard's result line comes once the break / shatter has fully played (owner 2026-11-27: it came mid-animation) */
const GATE_LINE_MS = GATE_MS + 200;
import { ItemModal } from './game/ItemModal';
import { ModalSprite } from './game/ModalFrame';
import { itemIcon } from './game/itemIcon';
import { useCaBonusLine } from './game/useCaBonusLine';
import { useHallExpiredLine } from './game/useHallLine';
import { HallLeaveModal } from './game/HallLeaveModal';
import { hotbarAction, nextSpeechId, parsePosKey, refusalLine, resultLine, speechStamp, STALE_LINE, targetLabel, targetPrompt, type Speech, type TargetKind } from './game/hotbarUse';
import { PixiBoard } from './game/PixiBoard';
import { RewardModal } from './game/RewardModal';
import { FoundModal } from './game/FoundModal';
import { useChestFind } from './game/useChestFind';
import { SpecialRoomModal } from './game/SpecialRoomModal';
import { hallStage, portalTravelAction, specialRoomHere, type RoomActionDef } from './game/specialRoom';
import { bossRewardHoldMs, grantedLine, altarLine, hallChosenLine, shrineWokenLine, holdsForBossSequence, rerollLine } from './game/rewardText';
import { BossPrompt, useBossPrompt } from './game/BossPrompts';
import { TextBoard } from './game/TextBoard';
import { useCatchUp } from './game/useCatchUp';
import { useGame } from './game/useGame';
import { BARRIER_PREVIEW } from './game/roomKit';
import { BARRIER_KINDS, MARK_KINDS, type BarrierKind } from './game/barrier';
// dev: barrier-01 — `/preview?scene=barrier`: the four locked corridors of the middle room draw the master barrier
if (import.meta.env.DEV && window.location.pathname === '/preview' && new URLSearchParams(window.location.search).get('scene') === 'barrier') {
  BARRIER_PREVIEW.on = true;
  const kinds = new URLSearchParams(window.location.search).get('kinds')?.split(',').filter((k): k is BarrierKind => (BARRIER_KINDS as readonly string[]).includes(k));
  if (kinds?.length === 2 || kinds?.length === 4) BARRIER_PREVIEW.kinds = kinds; // `&kinds=vault,crypt`: north + west, south + east; four: north, west, south, east
  const mark = new URLSearchParams(window.location.search).get('mark') as BarrierKind | null;
  if (mark && MARK_KINDS.includes(mark)) BARRIER_PREVIEW.mark = mark; // `&kinds=shortcut,shortcut&mark=multi`: every barrier carries this emblem (multi-room-03)
}
import { barrierSceneView, bossDoorSceneView, contentSceneTeams, contentSceneView, specialSceneView, intelSceneTeams, intelSceneView, FOG_WALK_STEPS, fogSceneView, portalSceneTeams, portalSceneView, previewTeams, previewView } from './game/previewFixture';
import { SPEC_ROUTES, SpecPage } from './docs/SpecPage';
import { DesignPage } from './docs/DesignPage';

// dev: the item-modal scene's Blood Contract (`item=blood-contract`) — a sample offer and rivals, one already bound
const CONTRACT_PREVIEW_OFFER = [{ id: 'zulrah', title: 'Kill Zulrah 85 times', minutes: 91 }, { id: 'zilyana', title: 'Kill Commander Zilyana 115 times', minutes: 91 }, { id: 'corrupted-gauntlet', title: 'Complete 25 Corrupted Gauntlets', minutes: 89 }];
const CONTRACT_PREVIEW_RIVALS = [{ ...previewTeams[1]!, contracted: true }, previewTeams[2]!, { teamId: 'gold', name: 'Team Gold', color: '#e9c46a', room: '', finished: false, roomsVisited: 3 }];
const TEXT_PANEL_KEY = 'rc-text-panel'; // hud-04

type AuthState = { kind: 'loading' } | { kind: 'anonymous' } | { kind: 'offline' } | { kind: 'user'; me: Me };

/** Owner 2026-11-30: no "Log in" button page — a logged-out visit goes straight to the Keycloak login (our theme).
 * Guard: if we already bounced to the login in the last minute and are still anonymous (cookie not kept, Keycloak
 * error …), stop and show the button instead of looping. */
const LOGIN_BOUNCE_KEY = 'rc-login-bounce';
const LOGIN_BOUNCE_MS = 60_000;
function autoLogin(): boolean {
  const last = Number(sessionStorage.getItem(LOGIN_BOUNCE_KEY) ?? 0);
  if (Date.now() - last < LOGIN_BOUNCE_MS) return false;
  sessionStorage.setItem(LOGIN_BOUNCE_KEY, String(Date.now()));
  window.location.replace('/api/auth/login');
  return true;
}

function useMe(): AuthState {
  const [state, setState] = useState<AuthState>({ kind: 'loading' });
  useEffect(() => {
    fetch('/api/auth/me')
      .then(async (res) => {
        if (!res.ok) return { kind: 'offline' as const }; // server trouble: don't bounce to the login
        const body = (await res.json()) as MeResponse;
        if (body.me) {
          sessionStorage.removeItem(LOGIN_BOUNCE_KEY);
          return { kind: 'user' as const, me: body.me };
        }
        const path = window.location.pathname; // only the pages that need a login (not /preview, /design, /not-invited)
        if ((path === '/' || path.startsWith('/admin')) && autoLogin()) return { kind: 'loading' as const }; // leaving for the login
        return { kind: 'anonymous' as const };
      })
      .then(setState)
      .catch(() => setState({ kind: 'offline' }));
  }, []);
  return state;
}

function NotInvited() {
  return (
    <main className="splash">
      <h1>{APP_NAME}</h1>
      <p>You are not on the guest list, adventurer.</p>
      <p className="status">Ask the dungeon master to add you to the players group, then try again.</p>
      <form method="post" action="/api/auth/logout">
        <button type="submit">Log out</button>
      </form>
    </main>
  );
}

/** dev preview `scene=effects` (team-panel-03): sample effects (preview wording, not the shared derivation), each way to end. */
const SAMPLE_EFFECTS: ActiveEffect[] = [
  { id: 'r1', type: 'relic', name: "Tomb-Seer's Eye", icon: 'tomb-seers-eye', description: 'Rooms two steps from where you have been show their kind.', condition: 'Kept for the rest of the event.', expiresOn: 'permanent' }, // crypt-06: the relic chips
  { id: 'r2', type: 'relic', name: "Forager's Pouch", icon: 'foragers-pouch', description: 'Valuable drops that count toward no task fill the pouch; full, it gives a Monster Room reward.', condition: 'Kept for the rest of the event.', progress: 7, target: 10, expiresOn: 'permanent' },
  { id: 's1', type: 'protection', name: 'Shield', icon: 'shield', description: 'Blocks the next hostile item aimed at the team.', condition: 'Spent when it blocks.', count: 2, expiresOn: 'trigger' },
  { id: 's2', type: 'contract', name: 'Blood Contract', icon: 'blood-contract', description: 'Finish 5 tasks in a row without a reroll for a rare reward.', condition: 'Ends when the goal is reached.', progress: 2, target: 5, expiresOn: 'completion' },
  { id: 's3', type: 'curse', name: 'Curse of Burden', icon: 'curse-of-burden', description: 'Every task needs one more drop.', condition: 'Until a teammate lifts it.', expiresOn: 'manual' },
  { id: 's4', type: 'protection', name: 'Mirror Charm', icon: 'mirror-charm', description: 'Reflects the next hostile item back at its caster.', condition: 'Spent when it reflects.', expiresOn: 'trigger' },
  { id: 's5', type: 'armed', name: 'Scavenger Bag', icon: 'scavenger-bag', description: '+1 rare item on the next Monster Room completion.', condition: 'Triggers on the next cleared Monster Room.', expiresOn: 'trigger' },
  { id: 's6', type: 'armed', name: 'Greedy Hands', icon: 'greedy-hands', description: 'The next reward offers 3 items; keep one.', condition: 'Triggers on the next reward offer.', expiresOn: 'trigger' },
  { id: 's7', type: 'protection', name: 'Portal Anchor', icon: 'portal-anchor', description: 'Blocks the next forced teleport or Swap Stone.', condition: 'Spent when it blocks.', expiresOn: 'trigger' },
  { id: 's8', type: 'cloak', name: 'Cloak of Invisibility', icon: 'cloak', description: 'Your team is hidden from rivals.', condition: 'Until you enter the next room.', expiresOn: 'trigger' },
  { id: 's9', type: 'luck', name: 'Lucky Coin', icon: 'lucky-coin', description: 'Double drops for this task.', condition: 'Ends with the task.', progress: 1, target: 3, expiresOn: 'completion' },
  { id: 's10', type: 'contract', name: 'Mimic Lure', icon: 'mimic-lure', description: 'The next normal chest your team opens is a mimic.', condition: 'Spent at the next chest.', expiresOn: 'trigger' },
];

/** feed-catch-up: tells the server what this player has seen; a lost call only means the line is told once more. */
const markFeedSeen = (at: string): void => void fetch('/api/game/feed-seen', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ at }) }).catch(() => undefined);

/** dev preview `/preview?catchup=1`: seven things happened while the player was away (five told, two counted). */
const CATCH_UP_SAMPLE: FeedEntry[] = [
  ['Team Green used a Curse of Burden on you: your Shield blocked it.', 'blocked:shield'],
  ["Team Green used a Thief's Hand on you: they took your Smoke Bomb.", 'applied'],
  ['A rival team used a Random Teleport on you: it worked.', 'applied'],
  ['A rival team used a Swap Stone on you: your Portal Anchor blocked it.', 'blocked:portal-anchor'],
  ['Team Green used a Curse of Burden on you: your task got heavier.', 'applied'],
  ['older', 'applied'],
  ['oldest', 'applied'],
].map(([text, outcome], i) => ({ id: `catchup-${i}`, at: new Date(Date.parse('2026-11-19T10:00:00.000Z') - i * 60_000).toISOString(), kind: 'item' as const, text: text!, mine: false, ...(outcome ? { outcome, onTeam: 'me' } : {}) }));

export function App() {
  const auth = useMe();
  const [speech, setSpeech] = useState<Speech | null>(null); // the hero's speech bubble (refusals, stale clicks)
  const [hudRef, hudVars, hudSlots] = useHudScale(); // hud-05: ×4 slots, as many as fit the row (owner 2026-10-04)
  const [legendShown, setLegendShown] = useState<string[]>([]); // layout-01: the teams whose character is on screen (PixiBoard onShown)
  const [rulesOpen, setRulesOpen] = useState(false); // layout-01: the rules scroll, from the header navigation
  const [boardFx, setBoardFx] = useState<BoardFx[]>([]); // sys-15: the item effects of the newest feed entries
  const [previewModal, setPreviewModal] = useState(true); // dev: the item-modal scene after Cancel
  // dev: barrier-04 — `/preview?unlock=<s>` opens the preview's locked doors after <s> seconds, like a rune used while we watch (the live dissolve)
  const [unlocked, setUnlocked] = useState(false);
  useEffect(() => {
    const s = import.meta.env.DEV && window.location.pathname === '/preview' ? new URLSearchParams(window.location.search).get('unlock') : null;
    if (s === null) return;
    const t = setTimeout(() => setUnlocked(true), Number(s) * 1000);
    return () => clearTimeout(t);
  }, []);
  // dev: sys-15 — `/preview?fx=shield`: the own hero holds a Shield (standing barrier), which breaks every 4 s and is back 1.6 s
  // later; the rival's breaks too (the caster's view). `fx=anchor` replays the Portal Anchor block every 2.4 s.
  const [previewFx, setPreviewFx] = useState<BoardFx[]>([]);
  const [previewShield, setPreviewShield] = useState(true);
  const [previewPort, setPreviewPort] = useState(false);
  useEffect(() => {
    if (!import.meta.env.DEV || window.location.pathname !== '/preview' || !['teleport', 'reveal'].includes(new URLSearchParams(window.location.search).get('fx') ?? '')) return;
    // `fx=reveal`: the two rooms are revealed for 8 s (the whole effect + a look at how it ends), forgotten for 1.5 s, again
    if (new URLSearchParams(window.location.search).get('fx') === 'reveal') {
      let timer: ReturnType<typeof setTimeout>;
      const flip = (on: boolean) => { setPreviewPort(on); timer = setTimeout(() => flip(!on), on ? 8000 : 1500); };
      timer = setTimeout(() => flip(true), 1000);
      return () => clearTimeout(timer);
    }
    const loop = setInterval(() => setPreviewPort((p) => !p), 3000);
    return () => clearInterval(loop);
  }, []);
  // dev: sys-15b — `/preview?fx=gate`: the own hero (moved next to the vault barrier) throws a Vault Rune that breaks it, the
  // barrier is back after 4.5 s, then a Null Shard that fails; every 11 s. `&only=open|fail` plays one kind; `&gate=crypt` the crypt barrier.
  const [previewGateOpen, setPreviewGateOpen] = useState(false);
  const [previewGateLine, setPreviewGateLine] = useState<{ id: number; text: string } | null>(null); // the hero's line on a failed Null Shard
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (!import.meta.env.DEV || window.location.pathname !== '/preview' || q.get('fx') !== 'gate') return;
    const only = q.get('only'), crypt = q.get('gate') === 'crypt', face = q.has('face'); // `face=1`: the barrier on the south corridor (front-facing) instead of the east one
    let n = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const fire = (open: boolean) => {
      n++;
      (window as unknown as { __fxN: number }).__fxN = n;
      if (open) setPreviewGateOpen(true);
      setPreviewFx([{ id: `preview-gate-${n}`, kind: 'gate', teamId: 'me', color: 0, gate: { item: open ? (crypt ? 'rune:bone' : 'rune:vault') : 'null-shard', to: face ? 'sewers-1-1' : 'sewers-0-2', open } }]);
      if (open) timers.push(setTimeout(() => setPreviewGateOpen(false), 4500));
      else timers.push(setTimeout(() => setPreviewGateLine({ id: nextSpeechId(), text: resultLine('no-effect', { picked: false }) ?? '' }), GATE_LINE_MS));
    };
    const round = () => {
      if (only !== 'fail') fire(true);
      if (!only) timers.push(setTimeout(() => fire(false), 5500));
      else if (only === 'fail') fire(false);
    };
    timers.push(setTimeout(round, 1500));
    const loop = setInterval(round, only ? 5500 : 11000);
    return () => { timers.forEach(clearTimeout); clearInterval(loop); };
  }, []);
  useEffect(() => {
    const kind = import.meta.env.DEV && window.location.pathname === '/preview' ? new URLSearchParams(window.location.search).get('fx') : null;
    if (!kind || kind === 'gate' || kind === 'mirror' || kind === 'both' || kind === 'teleport' || kind === 'reveal') return; // `fx=mirror` / `fx=both`: the held Mirror Charm floats (with the Shield standing); nothing fires
    const reflect = kind === 'reflect', shield = kind !== 'anchor'; // `fx=reflect`: the floating Mirror Charm flashes every 4 s and a new one is back 1.6 s later
    const color = BLOCK_COLOR[shield ? 'blocked:shield' : 'blocked:portal-anchor']!;
    let n = 0, back: ReturnType<typeof setTimeout> | undefined;
    const fire = () => {
      n++;
      (window as unknown as { __fxN: number }).__fxN = n;
      setPreviewFx(['me', 'other'].map((teamId) => ({ id: `preview-${n}-${teamId}`, kind: reflect ? ('reflect' as const) : shield ? ('break' as const) : ('block' as const), teamId, color })));
      if (shield) { setPreviewShield(false); back = setTimeout(() => setPreviewShield(true), 1600); }
    };
    const first = setTimeout(fire, shield ? 2500 : 600), loop = setInterval(fire, shield ? 4000 : 2400);
    return () => { clearTimeout(first); clearInterval(loop); clearTimeout(back); };
  }, []);
  // a teammate (or a drop) changed the team first: the hero says so on the refreshed board (sys-16)
  const onStale = useCallback((v: TeamView) => setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: STALE_LINE }), []);
  const { game, error, act, refresh, reveal, setReveal, freeMove: freeMoveOn, setFreeMove } = useGame(auth.kind === 'user', onStale);
  // hud-04: the old text panel is an admin dev aid only (owner: no text lists on the play screen); off by default, remembered per browser
  const [textPanel, setTextPanelState] = useState(() => localStorage.getItem(TEXT_PANEL_KEY) === '1');
  const setTextPanel = useCallback((on: boolean) => { localStorage.setItem(TEXT_PANEL_KEY, on ? '1' : '0'); setTextPanelState(on); }, []);
  const [lastLoot, setLastLoot] = useState<string[] | null>(null);
  // manual-upload-review: the screenshots waiting for an admin, counted on the Admin menu (refetched with every live update)
  const isAdmin = auth.kind === 'user' && auth.me.isAdmin;
  const [claimCount, setClaimCount] = useState(0);
  useEffect(() => {
    if (!isAdmin) return;
    let on = true;
    fetch('/api/admin/claims')
      .then(async (r) => { if (on && r.ok) setClaimCount(((await r.json()) as { claims: unknown[] }).claims.length); })
      .catch(() => undefined);
    return () => { on = false; };
  }, [isAdmin, game]);
  const freeMove = import.meta.env.DEV && freeMoveOn && auth.kind === 'user' && auth.me.isAdmin;
  const onMove = useCallback((to: string) => void act(freeMove ? 'dev-move' : 'move', { to }).then(() => setLastLoot(null)), [act, freeMove]);
  const view = useMemo(() => {
    const v = game?.view;
    return v && freeMove ? withFreeMoves(v) : v;
  }, [game, freeMove]);
  useCaBonusLine(view, setSpeech);
  useHallExpiredLine(view, setSpeech);
  const onUseKey = useCallback((to: string) => void act('use-key', { to }), [act]);
  // item refusals are said by the hero, not printed under the board
  // the hero reports a refusal, or an outcome the board cannot show (a stolen item, a Shield that blocked it)
  const runUseItem = useCallback(
    (item: string, target?: Record<string, unknown>) =>
      act('use-item', { item, ...(target ? { target } : {}) }, (reason, v) => v && setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: refusalLine(reason) })).then((r) => {
        const v = r?.view as TeamView | undefined;
        const detail = (r?.detail ?? {}) as Record<string, unknown>, line = r && v ? resultLine(String(r.outcome), detail) : null;
        if (!line || !v) return;
        // a Null Shard's verdict waits for the gate effect: the hero says it as the barrier shatters / the shard breaks in the air (owner 2026-11-27)
        const say = () => setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: line });
        if (typeof detail.picked === 'boolean') setTimeout(say, GATE_LINE_MS); else say();
      }),
    [act],
  );
  const onUseItem = useCallback((item: string, target?: Record<string, string>) => void runUseItem(item, target), [runUseItem]);
  // Sealed Pouch's take-out (item-08): the sealed unit is loose again, the pouch is gone; the hero says so
  const onTakeOut = useCallback(
    (item: string) =>
      void act('take-out', { item }, (reason, v) => v && setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: refusalLine(reason) })).then((r) => {
        const v = r?.view as TeamView | undefined;
        const detail = (r?.detail ?? {}) as Record<string, unknown>, line = r && v ? resultLine(String(r.outcome), detail) : null;
        if (!line || !v) return;
        // a Null Shard's verdict waits for the gate effect: the hero says it as the barrier shatters / the shard breaks in the air (owner 2026-11-27)
        const say = () => setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: line });
        if (typeof detail.picked === 'boolean') setTimeout(say, GATE_LINE_MS); else say();
      }),
    [act],
  );
  // contract-04: the Blood Contract's three tasks are rolled (once) by the server; the refreshed view carries them
  const onContractOffer = useCallback(() => void act('contract-offer', {}, (reason, v) => v && setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: refusalLine(reason) })), [act]);
  const onTeleport = useCallback(() => void act('teleport'), [act]);
  // reward-02: the first open offer gets the modal; owner 2026-10-16: no "Later", it stays until answered (a held or aimed offer waits in the bag)
  const pendingReward = view?.pendingRewards?.[0] ?? null;
  const [rewardHidden, setRewardHidden] = useState<string | null>(null);
  // boss-reward-02: a placement offer that just landed waits for the boss death + door sequence on the board
  const prevState = useRef<{ currentRoom: string; currentRoomDone: boolean } | null>(null);
  const [rewardHeld, setRewardHeld] = useState<string | null>(null);
  const holdTimer = useRef<number | null>(null); // survives view refreshes: only unmount clears it
  useEffect(() => {
    const st = view?.state;
    if (!st) return;
    if (pendingReward && rewardHeld !== pendingReward.id && holdTimer.current === null && holdsForBossSequence(prevState.current, st, pendingReward)) {
      setRewardHeld(pendingReward.id);
      holdTimer.current = window.setTimeout(() => { holdTimer.current = null; setRewardHeld(null); }, bossRewardHoldMs(view, pendingReward.room));
    }
    prevState.current = { currentRoom: st.currentRoom, currentRoomDone: st.currentRoomDone };
  }, [view, pendingReward, rewardHeld]);
  useEffect(() => () => { if (holdTimer.current !== null) window.clearTimeout(holdTimer.current); }, []);
  const sayRefusal = useCallback((reason: string, v: TeamView | undefined) => { if (v) setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: refusalLine(reason) }); }, []);
  const onChoosePool = useCallback((id: string, pool: 'buff' | 'sabotage') => void act(`rewards/${id}/choose-pool`, { pool }, sayRefusal), [act, sayRefusal]);
  const onRerollReward = useCallback(
    (id: string) =>
      void act(`rewards/${id}/reroll`, {}, sayRefusal).then((r) => {
        const v = r?.view as TeamView | undefined;
        if (r && v) setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: rerollLine((r.replaced as string[]) ?? []) });
      }),
    [act, sayRefusal],
  );
  const onAcceptReward = useCallback(
    (id: string, pick?: number) =>
      void act(`rewards/${id}/accept`, pick === undefined ? {} : { pick }, sayRefusal).then((r) => {
        const v = r?.view as TeamView | undefined;
        if (r && v) setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: grantedLine((r.granted as string[]) ?? []) });
      }),
    [act, sayRefusal],
  );
  // select mode (sys-12): the item being aimed; the valid rooms are recomputed from every view (a WS refresh keeps the mode)
  const [targeting, setTargeting] = useState<string | null>(null);
  const targetMode = useMemo(() => {
    if (!targeting || !view) return null;
    const a = hotbarAction(view, targeting);
    return a.kind === 'select-target' ? { item: targeting, valid: a.valid, targetKind: a.targetKind } : null;
  }, [targeting, view]);
  if (targeting && view && !targetMode) { // nothing left to aim at (used up, or the view changed): the mode ends and the hero says so
    setTargeting(null);
    setSpeech({ id: nextSpeechId(), stamp: speechStamp(view), text: 'Nothing left to use that on.' });
  }
  const cancelTarget = useCallback(() => { setTargeting(null); setSpeech(null); }, []);
  const onSelectTarget = useCallback((item: string, targetKind: TargetKind) => {
    setTargeting(item);
    if (view) setSpeech({ id: nextSpeechId(), stamp: speechStamp(view), text: targetPrompt(item, targetKind), options: [{ label: 'never mind', pick: cancelTarget }] });
  }, [view, cancelTarget]);
  // the board pick: the modal comes back to confirm it (owner, 2026-10-02: every item confirms in the modal, never the bubble)
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);
  const onTarget = useCallback((room: string) => setPendingTarget(room), []);
  const onUseTarget = useCallback(() => {
    if (!targetMode || !pendingTarget) return;
    const { item, targetKind } = targetMode;
    const cell = parsePosKey(pendingTarget);
    const target = cell ? { cell } : targetKind === 'adjacent-gate' ? { to: pendingTarget } : { room: pendingTarget };
    setPendingTarget(null);
    cancelTarget();
    void runUseItem(item, target);
  }, [targetMode, pendingTarget, runUseItem, cancelTarget]);
  if (pendingTarget && !targetMode) setPendingTarget(null); // the mode ended (used up, view changed) while the confirm was open
  // room-types-16 (owner: option A): the Ancient Portal's Travel — the hero asks, the other awake portals light up, the pick comes back to the modal to confirm
  const [portalAim, setPortalAim] = useState(false);
  const [portalPick, setPortalPick] = useState<string | null>(null);
  const portalTargets = view?.state.portalTargets;
  const portalMode = useMemo(() => (portalAim && portalTargets?.length ? { item: 'ancient-portal', valid: portalTargets } : null), [portalAim, portalTargets]);
  if (portalAim && !portalMode) { setPortalAim(false); setPortalPick(null); } // a teammate moved on: nothing left to pick
  const cancelPortal = useCallback(() => { setPortalAim(false); setPortalPick(null); setSpeech(null); }, []);
  const onAimPortal = useCallback(() => {
    setPortalAim(true);
    if (view) setSpeech({ id: nextSpeechId(), stamp: speechStamp(view), text: 'Which portal?', options: [{ label: 'never mind', pick: cancelPortal }] });
  }, [view, cancelPortal]);
  const rewardShowing = !!pendingReward && rewardHidden !== pendingReward.id && rewardHeld !== pendingReward.id && !targetMode && !pendingTarget && !portalMode;
  // room-types-03: the special room the team stands in gets its modal; "Leave it" hides it until the own-room tap
  const specialHere = view ? specialRoomHere(view) : null;
  const [roomHidden, setRoomHidden] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null); // room-types-14: a hovered scouted room shows its task on the plaque
  const curRoom = view?.state.currentRoom;
  const [roomSeen, setRoomSeen] = useState(curRoom);
  if (curRoom !== roomSeen) { setRoomSeen(curRoom); setRoomHidden(null); } // every new visit opens it again
  const onRoomAction = useCallback(async (a: RoomActionDef): Promise<true | { reason: string }> => {
    let refused: string | null = null;
    if (a.id === 'travel') { // room-types-16: not a room action — the team leaves, so it goes through the walk pipeline
      const r = await act('portal-travel', { to: a.args?.to }, (reason) => { refused = refusalLine(reason); });
      const v = r?.view as TeamView | undefined;
      if (r && v) {
        setPortalAim(false);
        setPortalPick(null);
        setRoomHidden(v.state.currentRoom); // the portal it stepped out of stays quiet; a tap on the own room opens it
        setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: 'Through the portal!' });
      }
      return r ? true : { reason: refused ?? 'The portal changed. Have another look.' };
    }
    const r = await act('room-action', { room: specialHere?.id, action: a.id, args: a.args ?? {} }, (reason) => { refused = refusalLine(reason); });
    const chosen = (r?.detail as { ca?: unknown } | undefined)?.ca, v = r?.view as TeamView | undefined;
    if (a.id === 'choose' && typeof chosen === 'string' && v) { // ca-07: the modal steps aside so the hero's line is seen
      setRoomHidden(specialHere?.id ?? null);
      setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: hallChosenLine(chosen, specialHere?.hall?.minutes ?? 60) });
    }
    if (a.id === 'offer' && r && v) { // room-types-14: the modal steps aside for the hero's line
      setRoomHidden(specialHere?.id ?? null);
      setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: altarLine(String((r.detail as { effect?: unknown } | undefined)?.effect ?? ''), v, specialHere?.id) });
    }
    if (a.id === 'wake' && r && v) { // room-types-10: the modal steps aside for the hero's line
      setRoomHidden(specialHere?.id ?? null);
      setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: shrineWokenLine((r.detail as { bossDelta?: number } | undefined)?.bossDelta ?? 1) });
    }
    if (a.id === 'fight' && r && v) { // room-types-04: the modal steps aside, the fight is on the task card
      setRoomHidden(specialHere?.id ?? null);
      setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: 'Have at you, mimic!' });
    }
    if ((a.id === 'forge' || a.id === 'swap' || a.id === 'steal') && r) setRoomHidden(specialHere?.id ?? null); // room-types-05: the stolen item pops up too // room-types-08 / 09: the new item pops up as a reward (owner)
    return r ? true : { reason: refused ?? 'The room changed. Have another look.' };
  }, [act, specialHere?.id, specialHere?.hall?.minutes]);
  useEffect(() => {
    if (!portalAim) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !portalPick) cancelPortal(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [portalAim, portalPick, cancelPortal]);
  useEffect(() => {
    if (!targeting) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') cancelTarget(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [targeting, cancelTarget]);
  // sys-11: a rival's action on the team toasts once — never on the first load, never for the team's own doings
  const seenFeed = useRef<Set<string> | null>(null);
  const [toast, setToast] = useState<FeedEntry | null>(null);
  const feed = view?.feed;
  useEffect(() => {
    if (!feed) return;
    if (!seenFeed.current) { seenFeed.current = new Set(feed.map((e) => e.id)); return; }
    const fresh = newRivalEntries(feed, seenFeed.current);
    const effects = feedFx(feed, seenFeed.current); // sys-15: new item effects play once on the board (none on the first feed of a page load)
    for (const e of feed) seenFeed.current.add(e.id);
    if (fresh.length) setToast(fresh[0]!);
    if (effects.length) setBoardFx(effects);
    if (fresh.length) markFeedSeen(fresh[0]!.at); // feed-catch-up: seen live, so not told again on the next visit
  }, [feed]);
  // feed-catch-up: on opening the board the hero tells what rivals did while this player was away (dev: `/preview?catchup=1`)
  const catchUpPreview = import.meta.env.DEV && window.location.pathname === '/preview' && new URLSearchParams(window.location.search).has('catchup');
  useCatchUp(catchUpPreview
    ? { feed: CATCH_UP_SAMPLE, seenAt: '2026-11-19T09:00:00.000Z', view: previewView, say: setSpeech, play: setPreviewFx, mark: () => undefined, repeatMs: 3000 }
    : { feed, seenAt: game?.view ? game.feedSeenAt ?? null : undefined, view, say: setSpeech, play: setBoardFx, mark: markFeedSeen });
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(t);
  }, [toast]);
  const boss = useBossPrompt(view, game?.team?.id ?? '');
  // on the board, the teleport and the open gate after a boss ask first (BossPrompts.tsx) instead of moving at once
  const bossRef = useRef({ view, boss, onMove });
  useEffect(() => { bossRef.current = { view, boss, onMove }; });
  // ca-07: walking out of the Hall while the trial runs asks first (it gives the trial up)
  const [leaveHall, setLeaveHall] = useState<{ to: string; trial: string } | null>(null);
  const onBoardMove = useCallback((to: string) => {
    const { view: v, boss: b, onMove: move } = bossRef.current;
    const here = v?.rooms.find((r) => r.id === v.state.currentRoom);
    if (here?.hall?.run && to !== here.id && hallStage(here) === 'running') { setLeaveHall({ to, trial: caById(here.hall.run.caId)?.name ?? 'the trial' }); return; }
    if (v?.state.moves.some((m) => m.to === to && m.teleport) || (b.prompt?.kind === 'continue' && b.prompt.to === to)) b.reopen();
    else move(to);
  }, []);
  // manual-upload-approval: a screenshot claim — multipart to the server; the refusal code comes back to the modal
  const [claimOpen, setClaimOpen] = useState(false);
  const onSendClaim = useCallback(async (c: ClaimInput): Promise<string | null> => {
    const form = new FormData();
    form.set('kind', c.kind); form.set('name', c.name); form.set('quantity', String(c.quantity)); form.set('day', localDay()); form.set('image', c.image);
    const res = await fetch('/api/game/claim', { method: 'POST', body: form, credentials: 'same-origin' }).catch(() => null);
    if (!res) return 'network';
    const body = (await res.json().catch(() => ({}))) as { error?: string; view?: TeamView };
    if (!res.ok) return body.error ?? `http ${res.status}`;
    setClaimOpen(false);
    const fresh = await refresh();
    const v = fresh?.view ?? body.view;
    if (v) setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: 'Screenshot sent. It counts once an admin accepts it.' });
    return null;
  }, [refresh]);
  // a tap on a way out the team cannot take yet: while a screenshot of this room waits, the hero says that is why
  const onBlockedMove = useCallback(() => {
    const v = bossRef.current.view;
    if (v?.claims?.some((c) => c.room === v.state.currentRoom)) setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: 'We wait here until an admin accepts our screenshot.' });
  }, []);
  const chestFind = useChestFind(); // anim-01-chest-open: the item rises out of the chest, then the found-item modal
  const { found: chestFound } = chestFind;
  const onOpenChest = useCallback(
    () => void act('open-chest').then((r) => {
      if (!r) return;
      const items = (r.items as string[]) ?? [];
      setLastLoot(items);
      const v = r.view as TeamView | undefined;
      if (r.mimic && v) setRoomHidden(null); // room-types-04: the mimic's modal opens
      if (r.mimic && v) setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: v.rooms.find((x) => x.id === v.state.currentRoom)?.chest?.mimic?.lured ? 'The lure worked: a mimic!' : "It's a mimic!" }); // hud-02: the hero announces it
      else if (v) chestFound(v.state.currentRoom, items);
    }),
    [act, chestFound],
  );
  // hud-02: a tap on the own room does what the panel's buttons did — undefined when there is nothing to do (no pointer cursor)
  const hereNow = view ? hereAction(view, boss.prompt?.kind) : null;
  const hereRef = useRef({ hereNow, view, onOpenChest, reopen: boss.reopen });
  useEffect(() => { hereRef.current = { hereNow, view, onOpenChest, reopen: boss.reopen }; });
  const onHereTap = useCallback(() => {
    const { hereNow: h, view: v, onOpenChest: open, reopen } = hereRef.current;
    if (h === 'chest') open();
    else if (h === 'chest-empty' && v) setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: 'This chest is empty. Someone has been here before us.' });
    else if (h === 'prompt') reopen();
    else if (h === 'special') setRoomHidden(null);
  }, []);
  const onHere = hereNow ? onHereTap : undefined;
  // dev: `?effects=N` shows N preview effects in the play screen's effects card (display only, the team's state is untouched)
  const effectsParam = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('effects') : null;
  const devEffects = effectsParam !== null && window.location.pathname !== '/preview' ? SAMPLE_EFFECTS.slice(0, Number(effectsParam) || SAMPLE_EFFECTS.length) : null;
  // dev: `?items=a,b*3` shows those items (one each, or ×n) in the play screen's hotbar instead of the team's (display only)
  const itemsShown = import.meta.env.DEV && window.location.pathname !== '/preview' ? new URLSearchParams(window.location.search).get('items') : null;
  const devInventory = itemsShown ? Object.fromEntries(itemsShown.split(',').filter(Boolean).map((e) => [e.split('*')[0]!, Number(e.split('*')[1] ?? 1) || 1])) : null;
  if (window.location.pathname === '/not-invited') return <NotInvited />;
  if (import.meta.env.DEV && window.location.pathname === '/preview') {
    const scene = new URLSearchParams(window.location.search).get('scene') ?? ''; // 'content' (content-kit 11) or 'fog-a' … (fog-of-war scenes)
    if (scene === 'fog-b') return <FogWalk />;
    if (scene === 'boss-door') return <DoorScene />;
    if (scene === 'layout') return <Suspense fallback={null}><LayoutScene view={{ ...previewView, state: { ...previewView.state, inventory: { 'rune:vault': 2, shield: 1, 'lucky-coin': 1, cloak: 1, 'mirror-charm': 1 } } }} teams={previewTeams} effects={SAMPLE_EFFECTS.slice(0, 4)} /></Suspense>; // FEATURES #36: the three-column play-screen mockup
    if (scene === 'heroes' || scene === 'heroes-walk') return <main className="splash"><h1>{APP_NAME}</h1><Suspense fallback={null}><HeroScene walk={scene === 'heroes-walk'} /></Suspense></main>; // team-characters-roster
    // dev: team-panel-03 — the bottom row with `effects=N` sample effects (icon chips, tooltips, "+N"); `tip=<i>` opens chip i's tooltip
    // dev: item-anim-01 — the cloak at every rarity side by side: one shared animation, told apart by colour family
    if (scene === 'showcase-auras') {
      const rarities: [Rarity, string][] = [['common', 'Common'], ['uncommon', 'Uncommon'], ['rare', 'Rare'], ['legendary', 'Legendary']];
      return (
        <main className="showcase-scene">
          <div className="showcase-row">
            {rarities.map(([rarity, name]) => (
              <figure key={rarity}><ModalSprite src={itemIcon('cloak')} item="cloak" rarity={rarity} /><figcaption>{name}</figcaption></figure>
            ))}
          </div>
        </main>
      );
    }
    // dev: item-anim-01 — the Item Showcase loops live, every item on its modal stage grouped by rarity; `items=a,b` picks some,
    // `tiers=1` shows each picked item at every rarity (to judge the rarity steps on one item)
    if (scene === 'showcase') {
      const params = new URLSearchParams(window.location.search);
      const pick = params.get('items')?.split(',').filter(Boolean);
      const picked = ITEM_DEFS.filter((d) => !pick || pick.includes(d.id));
      const defs = params.get('tiers') ? picked.flatMap((d) => (['legendary', 'rare', 'uncommon', 'common'] as const).map((rarity) => ({ ...d, rarity }))) : picked;
      return (
        <main className="showcase-scene">
          {(['legendary', 'rare', 'uncommon', 'common'] as const).map((r) => defs.some((d) => d.rarity === r) && (
            <section key={r}>
              <h2>{r[0]!.toUpperCase() + r.slice(1)}</h2>
              <div className="showcase-row">
                {defs.filter((d) => d.rarity === r).map((d) => (
                  <figure key={`${d.id}-${r}`}><ModalSprite src={itemIcon(d.id)} item={d.id} rarity={d.rarity} /><figcaption>{d.name}</figcaption></figure>
                ))}
              </div>
            </section>
          ))}
        </main>
      );
    }
    if (scene === 'walk') return <Suspense fallback={null}><ClearWalk /></Suspense>; // uncleared barriers: walk + clear on the real dev board
    if (scene === 'login') { // keycloakify-login-theme: `/preview?scene=login&page=login|forgot|update|error|logged-out|confirm-logout|info` (`&err`, `&sent`, `&user=`)
      const params = new URLSearchParams(window.location.search), page = (params.get('page') ?? 'login') as LoginPage;
      const err = params.has('err') ? ({ login: 'Wrong username or password.', forgot: 'There is no account with that username or email.', update: 'The two passwords are not the same.', error: 'This link has expired. Ask for a new one.', 'logged-out': null, 'confirm-logout': null, info: null } as const)[page] : null;
      return <LoginScreen page={page} error={err} info={page === 'info' ? 'Your account is updated.' : params.has('sent') ? 'We sent you an email with a link. It works for 5 minutes.' : null} next={page === 'info' ? { label: 'Back to RuneCrawl', href: '/preview?scene=login' } : null} username={params.get('user') ?? undefined} links={{ forgot: '/preview?scene=login&page=forgot', login: '/preview?scene=login', app: '/preview?scene=login' }} onSubmit={(f) => console.log('login preview submit', f)} />;
    }
    if (scene === 'claim') return <ClaimScene />; // manual-upload-approval: `/preview?scene=claim` (`&closed`, `&waiting`, `&nopw`, `&err=<code>`)
    if (scene === 'effects') {
      const n = Number(new URLSearchParams(window.location.search).get('effects') ?? 3);
      const effectsView = { ...previewView, activeEffects: SAMPLE_EFFECTS.slice(0, n) };
      return (
        <main className="game" style={{ minHeight: 0, paddingTop: '16rem' }}>
          <div className="play-bottom">
            <div className="play-task"><TaskPlaque view={previewView} /></div>
            <ActiveEffectsCard view={effectsView} />
          </div>
        </main>
      );
    }
    const shownScene = scene === 'content' ? contentSceneView : scene === 'special' ? specialSceneView : scene === 'barrier' ? barrierSceneView : scene === 'portal' ? portalSceneView : scene === 'intel' ? intelSceneView : scene.startsWith('fog-') ? fogSceneView(scene.slice(4)) : previewView;
    // dev: sys-15b — `/preview?fx=reveal`: an item tells the team about two rooms in the mist (one only known, one with its content), then they are forgotten again, on a loop
    const shown = new URLSearchParams(window.location.search).get('fx') === 'reveal' && previewPort
      ? { ...shownScene, rooms: [...shownScene.rooms, // both as a Clairvoyance leaves them: content + the sides they open to (owner 2026-11-25) — the rooms beyond stay under the mist
        { id: 'sewers-2-2', labyrinth: 'sewers', kind: 'chest' as const, name: 'Chest', x: 2, y: 2, visited: false, intel: { kind: true as const, content: true as const, sides: true as const }, chest: { emptied: false }, openings: ['N' as const, 'E' as const, 'W' as const] },
        { id: 'sewers-0-3', labyrinth: 'sewers', kind: 'chest' as const, name: 'Chest', x: 3, y: 0, visited: false, intel: { kind: true as const, content: true as const, sides: true as const }, chest: { emptied: false }, openings: ['S' as const, 'W' as const] }],
        edges: [...shownScene.edges, { from: 'sewers-2-1', to: 'sewers-2-2' }, { from: 'sewers-1-2', to: 'sewers-2-2' }, { from: 'sewers-0-2', to: 'sewers-0-3' }] }
      : shownScene;
    // dev: `pools=mzv,myg,mhb` gives the scene's task rooms those pool ids in order — any pool boss / multi-boss room on the live board (task-pool-04)
    const poolsParam = new URLSearchParams(window.location.search).get('pools')?.split(',').filter(Boolean) ?? [];
    let poolAt = 0;
    const pooled = poolsParam.length ? { ...shown, rooms: shown.rooms.map((r) => (r.kind === 'task' && r.task && poolAt < poolsParam.length ? { ...r, task: { ...r.task, pool: `${poolsParam[poolAt++]}#1` } } : r)) } : shown;
    // dev: `theme=tob` draws the scene's labyrinths in that theme — e.g. another end boss on the dais (board-plates-and-bosses)
    const themeRaw = new URLSearchParams(window.location.search).get('theme'), themeParam = themeRaw === 'toa' || themeRaw === 'cox' || themeRaw === 'tob' ? themeRaw : null;
    const themed = themeParam ? { ...pooled, board: { ...pooled.board, labyrinths: pooled.board.labyrinths.map((l): typeof l => ({ ...l, theme: themeParam })) } } : pooled;
    const doored0 = unlocked ? { ...themed, edges: themed.edges.map((e) => (e.door ? { ...e, door: { ...e.door, open: true } } : e)) } : themed;
    // dev: sys-15b `fx=gate` — the hero stands in the room by the vault barrier, which opens while the preview says so
    const gateScene = new URLSearchParams(window.location.search).get('fx') === 'gate', gateKey = new URLSearchParams(window.location.search).get('gate') === 'crypt' ? 'rune:bone' : 'rune:vault';
    const doored = gateScene ? { ...doored0, state: { ...doored0.state, currentRoom: 'sewers-0-1' }, edges: doored0.edges.map((e) => (new URLSearchParams(window.location.search).has('face') ? ([e.from, e.to].sort().join('|') === 'sewers-0-1|sewers-1-1' ? { ...e, door: { key: gateKey, open: previewGateOpen } } : e.door ? { ...e, door: undefined } : e) : e.door ? { ...e, door: { key: gateKey, open: previewGateOpen } } : e)) } : doored0;
    const fxParam = new URLSearchParams(window.location.search).get('fx'), held = [...(fxParam === 'both' || (fxParam === 'shield' && previewShield) ? ['shield'] : []), ...(fxParam === 'both' || fxParam === 'mirror' || (fxParam === 'reflect' && previewShield) ? ['mirror-charm'] : [])];
    const view = held.length ? { ...doored, activeEffects: SAMPLE_EFFECTS.filter((e) => held.includes(e.icon)) } : doored; // sys-15: the Shield's standing barrier, the floating Mirror Charm
    // dev: `items=a,b,c` fills the hotbar with those registry items (one each) — icon-row review captures
    const itemsParam = new URLSearchParams(window.location.search).get('items');
    const sampleInventory = itemsParam ? Object.fromEntries(itemsParam.split(',').filter(Boolean).map((id) => [id, 1])) : { 'rune:vault': 2, shield: 1, 'lucky-coin': 1, cloak: 1, 'mirror-charm': 1 };
    const hotbarView = { ...view, state: { ...view.state, inventory: sampleInventory } };
    // dev: `ask=1` shows a sample question bubble (the preview has no room with two barriers)
    const ask = new URLSearchParams(window.location.search).has('ask');
    // dev: `item=<id>` picks the item in the item-modal scene; `doors=1` the door-choice step, `pressed=1` / `hover=1` the button faces
    const modalItem = new URLSearchParams(window.location.search).get('item') ?? 'rune:vault';
    const modalPreview = { pressed: new URLSearchParams(window.location.search).has('pressed'), hover: new URLSearchParams(window.location.search).has('hover'), doors: new URLSearchParams(window.location.search).has('doors') };
    // dev: `stale=1` shows the line the hero says when a teammate moved first (sys-16)
    const staleSample: Speech | null = new URLSearchParams(window.location.search).has('stale') ? { id: -2, stamp: speechStamp(hotbarView), text: STALE_LINE } : null;
    const sample: Speech = { id: -1, stamp: speechStamp(hotbarView), text: 'Which barrier should I open with the Vault Rune?', options: [{ label: 'the north barrier', pick: () => undefined }, { label: 'the east barrier', pick: () => undefined }, { label: 'never mind', pick: () => undefined }] };
    // dev: sys-15b — `/preview?fx=teleport`: the own hero teleports between the middle room and the top-left one every 3 s
    const portTeams = new URLSearchParams(window.location.search).get('fx') === 'teleport' ? previewTeams.map((t) => (t.teamId === 'me' && previewPort ? { ...t, room: 'sewers-0-0' } : t)) : previewTeams;
    const gateTeams = portTeams.map((t) => (new URLSearchParams(window.location.search).get('fx') !== 'gate' ? t : t.teamId === 'me' ? { ...t, room: 'sewers-0-1' } : t.teamId === 'other' ? { ...t, room: 'sewers-1-1' } : t));
    const sceneTeams = scene === 'portal' ? portalSceneTeams : scene === 'intel' ? intelSceneTeams : scene === 'content' || scene === 'special' || scene === 'barrier' || scene.startsWith('fog-') ? contentSceneTeams : gateTeams;
    // dev: `heroes=1` stands heroes in the content scene's chest, enemy, key and boss rooms, in the special scene's lit rooms, or in the portal rooms (hero vs content overlap)
    const heroes = new URLSearchParams(window.location.search).has('heroes');
    const teams = heroes && scene === 'content'
      ? ['scene-chest-0', 'scene-enemy-6', 'scene-chest-open-2', 'scene-boss'].map((room, i) => ({ ...previewTeams[i % previewTeams.length]!, room }))
      : heroes && scene === 'special' ? ['sp-shrine', 'sp-vault', 'sp-hall', 'sp-altar', 'sp-joker', 'sp-portal-b'].map((room, i) => ({ ...previewTeams[i % previewTeams.length]!, teamId: `sp-${i}`, room })) // room-ambient-light: a hero in every kind of lit room
      : heroes && scene === 'portal' ? sceneTeams.map((t) => ({ ...t, room: t.room.replace(/-a-5$/, '-portal-1') })) : sceneTeams;
    return (
      <main className={scene === 'hotbar' ? 'game' : 'splash'}> {/* sys-14: the hotbar scene lays out like the play screen, so its HUD row gets the game's width */}
        <h1>{APP_NAME}</h1>
        <PixiBoard view={scene === 'hotbar' ? hotbarView : view} teams={teams} myTeamId="me" labyrinthsShown={scene === 'portal' ? 3 : scene === 'boss-door' ? 2 : undefined} speech={speech ?? (previewGateLine && scene !== 'hotbar' ? { id: previewGateLine.id, stamp: speechStamp(view), text: previewGateLine.text } : null) ?? (scene === 'hotbar' && ask ? sample : scene === 'hotbar' ? staleSample : null)} fx={previewFx} onMove={(to) => ((window as unknown as { __moves: string[] }).__moves ??= []).push(to)} />
        {/* item-modal-03: the real modal over the dimmed board (`item=<id>`); Use item / doors log to window.__items / __keys */}
        {scene === 'item-modal' && previewModal && (
          <ItemModal item={modalItem} view={modalItem === 'blood-contract' ? { ...hotbarView, state: { ...hotbarView.state, inventory: { 'blood-contract': 1 }, contractOffer: CONTRACT_PREVIEW_OFFER } } : hotbarView} rivals={modalItem === 'blood-contract' ? CONTRACT_PREVIEW_RIVALS : undefined} preview={modalPreview} onClose={() => setPreviewModal(false)} onUseKey={(to) => ((window as unknown as { __keys: string[] }).__keys ??= []).push(to)} onUseItem={(item, target) => ((window as unknown as { __items: string[] }).__items ??= []).push(target ? `${item} ${JSON.stringify(target)}` : item)} />
        )}
        {scene === 'hotbar' && <div className="hud-row" ref={hudRef} style={hudVars}><Hotbar view={hotbarView} onUseKey={(to) => ((window as unknown as { __keys: string[] }).__keys ??= []).push(to)} onUseItem={(item) => ((window as unknown as { __items: string[] }).__items ??= []).push(item)}  slots={hudSlots} /></div>} {/* inventory-hotbar: one key stack, registry items in registry order (sys-02) + empty slots */} {/* sys-14: the game's HUD row (bar art, slot count), so the preview matches the play screen */}
      </main>
    );
  }
  if (import.meta.env.DEV && window.location.pathname === '/design') return <DesignPage />; // design system: every sprite in a grid
  if (import.meta.env.DEV && SPEC_ROUTES.includes(window.location.pathname)) return <SpecPage path={window.location.pathname} />;
  if (window.location.pathname === '/admin/claims') {
    if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('preview')) return <ClaimsPage preview={new URLSearchParams(window.location.search).has('empty') ? [] : CLAIMS_PREVIEW} />;
    if (auth.kind === 'loading') return <main className="splash">…</main>;
    if (auth.kind !== 'user' || !auth.me.isAdmin) return <main className="splash"><p>Admins only.</p><a className="button" href="/">Back</a></main>;
    return <ClaimsPage />;
  }
  if (window.location.pathname === '/admin') {
    if (auth.kind === 'loading') return <main className="splash">…</main>;
    if (auth.kind !== 'user' || !auth.me.isAdmin) return <main className="splash"><p>Admins only.</p><a className="button" href="/">Back</a></main>;
    return <AdminPage />;
  }

  if (auth.kind !== 'user') {
    // a logged-out visit goes straight to the login page; the splash only shows while loading/redirecting, or as the
    // fallback when the server is unreachable or the bounce guard stopped a loop
    return (
      <main className="splash">
        <h1>{APP_NAME}</h1>
        {auth.kind === 'loading' ? (
          <p className="status">...</p>
        ) : (
          <>
            <p className="status">{auth.kind === 'offline' ? 'The server is not answering. Try again in a moment.' : 'The login did not go through.'}</p>
            <a className="button" href="/api/auth/login">
              Log in
            </a>
          </>
        )}
      </main>
    );
  }

  const me = auth.me;
  return (
    <main className="game play3"> {/* layout-01 (FEATURES #36): the three-column play screen */}
      <header className="topbar">
        <span className="brand">{APP_NAME}</span>
        <span className="who">
          {me.displayName ?? me.username}
          {me.isAdmin && <span className="badge">admin</span>}
          {game?.team && (
            <>
              {' · '}
              <span className="swatch" style={{ background: game.team.color }} /> {game.team.name}
            </>
          )}
        </span>
        <nav>
          {me.isAdmin && (
            <details className="menu"> {/* layout-01: the admin's tools in one menu, so the header stays one line */}
              <summary title={claimCount ? `Admin tools: ${claimCount} screenshot${claimCount > 1 ? 's' : ''} waiting` : 'Admin tools'}>Admin{claimCount > 0 && <span className="admin-count">{claimCount}</span>}</summary>
              <div className="menu-panel menu-admin">
                <a href="/admin">Dungeon master</a>
                <a href="/admin/claims">Screenshots{claimCount > 0 ? ` (${claimCount} waiting)` : ''}</a>
                <label className="reveal" title="Admin preview: show every cell (players always see fog)">
                  <input type="checkbox" checked={reveal} onChange={(e) => setReveal(e.target.checked)} /> reveal board
                </label>
                {import.meta.env.DEV && (
                  <label className="reveal" title="Dev only: walk through any passage, ignoring tasks, locked doors and one-way arrows">
                    <input type="checkbox" checked={freeMoveOn} onChange={(e) => setFreeMove(e.target.checked)} /> free move
                  </label>
                )}
                <label className="reveal" title="Admin dev aid: the old text panel under the board (players never see it)">
                  <input type="checkbox" checked={textPanel} onChange={(e) => setTextPanel(e.target.checked)} /> text panel
                </label>
              </div>
            </details>
          )}
          <button type="button" className="link" onClick={() => setRulesOpen(true)}>Rules</button> {/* layout-01: rules in the navigation (owner 2026-10-20) */}
          <details className="menu"> {/* hud-04: Dink setup moved off the play screen into a small header menu */}
            <summary title="Dink setup">Setup</summary>
            <div className="menu-panel">
              <p><strong>RSN:</strong> {me.rsn ?? 'not set yet — ask the dungeon master'}</p>
              <p>In RuneLite, open the "Dink for Discord" plugin and paste this as the Primary Webhook URL. Keep it private: it identifies you.</p>
              <code>{me.dinkWebhookUrl}</code>
              <p>Turn on these notifiers: Loot (Min Loot Value 0, with Include Clue Loot on), Kill Count and Combat Achievements.</p>
              <p>Under Kill Count, set "Kill Count Interval" to 1 (Dink's default is 50) and leave "Personal Best" on, so every kill is reported.</p>
              <p>In the OSRS settings, turn on "Combat Achievement Tasks – Repeat completion", so a task you already own still counts here.</p>
            </div>
          </details>
          <form method="post" action="/api/auth/logout">
            <button type="submit" className="link">
              Log out
            </button>
          </form>
        </nav>
      </header>
      {toast && <Toast entry={toast} onClose={() => setToast(null)} />}
      {game ? (
        <>
          {game.event && view && (
            <div className="play3-grid"> {/* layout-01: teams left, board middle, event / task / effects right, the hotbar across the bottom */}
              <aside className="play3-left"><TeamLegend teams={game.teams ?? []} myTeamId={game.team?.id ?? ''} shown={legendShown} /><ItemLog feed={view.feed ?? []} drops={view.logDrops ?? []} /></aside> {/* item-log-widget: the scrollable item log under the teams */}
              <div className="play3-mid">
                <PixiBoard view={view} teams={game.teams ?? []} myTeamId={game.team?.id ?? ''} speech={speech} fx={boardFx} burst={chestFind.burst} onBurst={chestFind.onBurst} onMove={onBoardMove} onBlocked={onBlockedMove} onHere={onHere} targetMode={targetMode ?? portalMode} onTarget={portalMode ? setPortalPick : onTarget} onHover={setHovered} revealAll={!!game.revealAll} clearBarriers onShown={setLegendShown} labyrinthsShown={import.meta.env.DEV && game.revealAll ? 3 : undefined} /> {/* dev: reveal-all shows every labyrinth's shape (board-layouts-01) */}
              </div>
              <aside className="play3-right">
                <EventCard name={game.event.name} startsAt={game.event.startsAt} endsAt={game.event.endsAt} />
                <ContractCard view={view} /> {/* contract-04: the Blood Contract that binds the team, above its locked task card */}
                <div className="play-task">
                  <TaskPlaque view={view} hover={hovered} />
                  <HudSide view={view} onOpenReward={() => setRewardHidden(null)} /> {/* hud-02: armed markers + the glowing reward bag */}
                </div>
                <ClaimButton view={view} onOpen={() => setClaimOpen(true)} /> {/* manual-upload-approval: a screenshot for what Dink missed, under the task card */}
                <ActiveEffectsCard view={devEffects ? { ...view, activeEffects: devEffects } : view} /> {/* team-panel-02; the latest-drops card left the play screen (owner 2026-10-20) */}
              </aside>
              <div className="hud-row play3-bar" ref={hudRef} style={hudVars}> {/* ten 3× slots need ~1230 px: the full width, under all three columns */}
                <Hotbar view={devInventory ? { ...view, state: { ...view.state, inventory: devInventory } } : view} onUseKey={onUseKey} onUseItem={onUseItem} onSelectTarget={onSelectTarget} targeting={targeting} onCancelTarget={cancelTarget} rivals={(game.teams ?? []).filter((t) => t.teamId !== game.team?.id)} onTakeOut={onTakeOut} onContractOffer={onContractOffer} slots={hudSlots} />
              </div>
            </div>
          )}
          {view && targetMode && pendingTarget && <ItemModal item={targetMode.item} view={view} confirmTarget={{ label: targetLabel(view, pendingTarget) }} onUseTarget={onUseTarget} onClose={() => setPendingTarget(null)} onUseKey={onUseKey} onUseItem={onUseItem} />} {/* sys-12: Cancel goes back to picking */} {/* under the board, never over it (owner) */}
          {chestFind.shown && <FoundModal items={chestFind.shown.items} from={chestFind.shown.from} onClose={chestFind.close} />} {/* anim-01-chest-open */}
          {rewardShowing && pendingReward && <RewardModal pending={pendingReward} coins={view?.state.inventory['lucky-coin'] ?? 0} onChoose={onChoosePool} onAccept={onAcceptReward} onReroll={onRerollReward} />} {/* reward-02 */}
          {view && specialHere && roomHidden !== specialHere.id && !rewardShowing && !targetMode && !pendingTarget && !portalMode && !(boss.open && boss.prompt) && <SpecialRoomModal key={specialHere.id} view={view} room={specialHere} onAction={onRoomAction} onAim={onAimPortal} onClose={() => setRoomHidden(specialHere.id)} />} {/* room-types-03 */}
          {view && specialHere && portalMode && portalPick && <SpecialRoomModal key={`travel-${portalPick}`} view={view} room={specialHere} confirm={portalTravelAction(view, portalPick)} onAction={onRoomAction} onBack={() => setPortalPick(null)} onClose={cancelPortal} />} {/* room-types-16: Back returns to the pick */}
          {rulesOpen && <RulesModal onClose={() => setRulesOpen(false)} />}
          {view && claimOpen && <ClaimModal view={view} onSend={onSendClaim} onClose={() => setClaimOpen(false)} />} {/* manual-upload-approval */}
          {leaveHall && <HallLeaveModal trial={leaveHall.trial} onLeave={() => { onMove(leaveHall.to); setLeaveHall(null); }} onStay={() => setLeaveHall(null)} />} {/* ca-07 */}
          {!game.event && <p className="status">No event is running, or you are not on a team yet.</p>}
          {error && <div className="toast toast-error" role="alert">{error}</div>} {/* hud-04: a failed action, where the panel used to print it */}
          {me.isAdmin && textPanel && ( // hud-04: dev aid only
            <TextBoard game={view ? { ...game, view } : game} error={error} onMove={onMove} onUseKey={onUseKey} onOpenChest={onOpenChest} lastLoot={lastLoot} bossPrompt={boss.prompt?.kind} onBossPrompt={boss.reopen} onOpenReward={() => setRewardHidden(null)} />
          )}
          {boss.open && boss.prompt && !rewardShowing && ( // boss-reward-02: the placement reward first, the door prompt after
            <BossPrompt
              kind={boss.prompt.kind}
              onYes={() => { boss.dismiss(); if (boss.prompt!.kind === 'teleport') onTeleport(); else onMove(boss.prompt!.to!); }}
              onNo={boss.dismiss}
            />
          )}
        </>
      ) : (
        <p className="status">Loading the dungeon...</p>
      )}
    </main>
  );
}

/** Dev free move: every room joined to the current one by a known passage is a move, none of them blocked. */
function withFreeMoves(view: TeamView): TeamView {
  const cur = view.state.currentRoom;
  const moves = [
    ...view.edges.filter((e) => (e.from === cur || e.to === cur) && !e.teleport).map((e) => ({ to: e.from === cur ? e.to : e.from })),
    ...view.state.moves.filter((m) => m.teleport).map((m) => ({ to: m.to, teleport: true as const })), // the teleport keeps its prompt
  ];
  return { ...view, state: { ...view.state, moves } };
}

/** Dev-only boss exit door scene (boss-exit-door): the right-hand room's door loops sealed → reveal → open. */
const DOOR_CYCLE = [2500, 7500]; // sealed for 2.5 s, then open (the 4.9-s death + reveal plays) for 7.5 s
/** Dev door scene: document.hidden reads true until `window.__show()` (the boss sequence waits for the tab). */
function fakeHiddenTab() {
  if (Object.getOwnPropertyDescriptor(document, 'hidden')) return;
  const w = window as unknown as { __shown?: boolean; __show: () => void };
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => !w.__shown });
  w.__show = () => { w.__shown = true; document.dispatchEvent(new Event('visibilitychange')); };
}

function DoorScene() {
  const q = new URLSearchParams(window.location.search);
  const [open, setOpen] = useState(q.has('dink')); // dink: the room is already open on load (a kill that landed while away)
  if (q.has('hidden')) fakeHiddenTab(); // hidden: a background tab until __show()
  const hold = q.has('hold'); // captures: open once, then stay open…
  if (q.has('freeze')) (window as unknown as { __doorFreeze?: number }).__doorFreeze ??= Number(q.get('freeze')); // …held at t ms of the reveal
  useEffect(() => {
    if (hold && open) return;
    const id = window.setTimeout(() => setOpen((o) => !o), DOOR_CYCLE[open ? 1 : 0]);
    return () => window.clearTimeout(id);
  }, [open, hold]);
  const th = q.get('theme'), theme = th === 'tob' || th === 'cox' ? th : 'toa'; // dev: the other end bosses' defeats
  const view = useMemo(() => bossDoorSceneView(open ? 'open' : 'sealed', theme), [open, theme]);
  return (
    <main className="splash">
      <h1>{APP_NAME}</h1>
      <PixiBoard view={view} teams={[]} myTeamId="me" labyrinthsShown={2} onMove={() => undefined} />
    </main>
  );
}

/** Dev-only fog scene B (art/FOG-OF-WAR.md): the scripted walk, one step every FOG_WALK_MS; `window.__fogStep(n)` jumps (captures). */
const FOG_WALK_MS = 3000;
function FogWalk() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % FOG_WALK_STEPS), FOG_WALK_MS);
    (window as unknown as { __fogStep: (n: number) => void }).__fogStep = (n) => { window.clearInterval(id); setStep(n); };
    return () => window.clearInterval(id);
  }, []);
  const view = useMemo(() => fogSceneView(`b${step}`), [step]);
  return (
    <main className="splash">
      <h1>{APP_NAME}</h1>
      <PixiBoard view={view} teams={contentSceneTeams} myTeamId="me" onMove={() => undefined} />
    </main>
  );
}

/** dev: the screenshot claim (manual-upload-approval) on the preview's task card, with sample choices and password. */
function ClaimScene() {
  const q = new URLSearchParams(window.location.search);
  const [open, setOpen] = useState(!q.has('closed'));
  const here = previewView.state.currentRoom;
  const view: TeamView = {
    ...previewView,
    claimChoices: { items: ['Twisted bow', 'Olmlet', 'Dragon bones'], kills: ['Great Olm'], cas: [] },
    passwords: q.has('nopw') ? [] : [{ day: localDay(), password: 'blue lobster' }],
    claims: q.has('waiting') ? [{ id: 'c1', kind: 'item', name: 'Twisted bow', quantity: 1, room: here, at: new Date().toISOString() }] : [],
  };
  const onSend = async () => { await new Promise((r) => setTimeout(r, 400)); return q.get('err'); };
  return (
    <main className="game" style={{ minHeight: 0, paddingTop: '4rem' }}>
      <aside className="play3-right" style={{ maxWidth: '22rem' }}>
        <div className="play-task"><TaskPlaque view={view} /></div>
        <ClaimButton view={view} onOpen={() => setOpen(true)} />
      </aside>
      {open && <ClaimModal view={view} onSend={onSend} onClose={() => setOpen(false)} />}
    </main>
  );
}
