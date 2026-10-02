import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { APP_NAME, itemDef, itemName, type Me, type MeResponse, type TeamView } from '@runecrawl/shared';
import { AdminPage } from './admin/AdminPage';
import { Hotbar } from './game/Hotbar';
import { ModalButton, ModalDivider, ModalFrame, ModalPanel, ModalPlaque, ModalSprite } from './game/ModalFrame';
import { nextSpeechId, refusalLine, speechStamp, STALE_LINE, type Speech } from './game/hotbarUse';
import { PixiBoard } from './game/PixiBoard';
import { BossPrompt, useBossPrompt } from './game/BossPrompts';
import { TextBoard } from './game/TextBoard';
import { useGame } from './game/useGame';
import { bossDoorSceneView, contentSceneTeams, contentSceneView, FOG_WALK_STEPS, fogSceneView, portalSceneTeams, portalSceneView, previewTeams, previewView } from './game/previewFixture';
import { SPEC_ROUTES, SpecPage } from './docs/SpecPage';

type AuthState = { kind: 'loading' } | { kind: 'anonymous' } | { kind: 'user'; me: Me };

function useMe(): AuthState {
  const [state, setState] = useState<AuthState>({ kind: 'loading' });
  useEffect(() => {
    fetch('/api/auth/me')
      .then(async (res) => {
        const body = res.ok ? ((await res.json()) as MeResponse) : { me: null };
        return body.me ? { kind: 'user' as const, me: body.me } : { kind: 'anonymous' as const };
      })
      .then(setState)
      .catch(() => setState({ kind: 'anonymous' }));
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

export function App() {
  const auth = useMe();
  const [speech, setSpeech] = useState<Speech | null>(null); // the hero's speech bubble (hotbar feedback)
  // a teammate (or a drop) changed the team first: the hero says so on the refreshed board (sys-16)
  const onStale = useCallback((v: TeamView) => setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: STALE_LINE }), []);
  const { game, error, act, reveal, setReveal, freeMove: freeMoveOn, setFreeMove } = useGame(auth.kind === 'user', onStale);
  const [lastLoot, setLastLoot] = useState<string[] | null>(null);
  const freeMove = import.meta.env.DEV && freeMoveOn && auth.kind === 'user' && auth.me.isAdmin;
  const onMove = useCallback((to: string) => void act(freeMove ? 'dev-move' : 'move', { to }).then(() => setLastLoot(null)), [act, freeMove]);
  const view = useMemo(() => {
    const v = game?.view;
    return v && freeMove ? withFreeMoves(v) : v;
  }, [game, freeMove]);
  const onUseKey = useCallback((to: string) => void act('use-key', { to }), [act]);
  // item refusals are said by the hero, not printed under the board
  const onUseItem = useCallback(
    (item: string) => void act('use-item', { item }, (reason, v) => v && setSpeech({ id: nextSpeechId(), stamp: speechStamp(v), text: refusalLine(reason) })),
    [act],
  );
  const onTeleport = useCallback(() => void act('teleport'), [act]);
  const boss = useBossPrompt(view, game?.team?.id ?? '');
  // on the board, the teleport and the open gate after a boss ask first (BossPrompts.tsx) instead of moving at once
  const bossRef = useRef({ view, boss, onMove });
  useEffect(() => { bossRef.current = { view, boss, onMove }; });
  const onBoardMove = useCallback((to: string) => {
    const { view: v, boss: b, onMove: move } = bossRef.current;
    if (v?.state.moves.some((m) => m.to === to && m.teleport) || (b.prompt?.kind === 'continue' && b.prompt.to === to)) b.reopen();
    else move(to);
  }, []);
  const onOpenChest = useCallback(
    () => void act('open-chest').then((r) => r && setLastLoot((r.items as string[]) ?? [])),
    [act],
  );
  if (window.location.pathname === '/not-invited') return <NotInvited />;
  if (import.meta.env.DEV && window.location.pathname === '/preview') {
    const scene = new URLSearchParams(window.location.search).get('scene') ?? ''; // 'content' (content-kit 11) or 'fog-a' … (fog-of-war scenes)
    if (scene === 'fog-b') return <FogWalk />;
    if (scene === 'boss-door') return <DoorScene />;
    const view = scene === 'content' ? contentSceneView : scene === 'portal' ? portalSceneView : scene.startsWith('fog-') ? fogSceneView(scene.slice(4)) : previewView;
    const hotbarView = { ...view, state: { ...view.state, inventory: { 'key:bronze': 2, shield: 1, 'lucky-coin': 1, cloak: 1, 'mirror-charm': 1 } } };
    // dev: `ask=1` shows a sample question bubble (the preview has no room with two locked doors)
    const ask = new URLSearchParams(window.location.search).has('ask');
    // dev: `item=<id>` picks the item shown in the item-modal scene (the sprite stays the bronze key until item-modal-05)
    const modalItem = new URLSearchParams(window.location.search).get('item') ?? 'key:bronze';
    const modalOff = new URLSearchParams(window.location.search).has('off');
    // dev: `stale=1` shows the line the hero says when a teammate moved first (sys-16)
    const staleSample: Speech | null = new URLSearchParams(window.location.search).has('stale') ? { id: -2, stamp: speechStamp(hotbarView), text: STALE_LINE } : null;
    const sample: Speech = { id: -1, stamp: speechStamp(hotbarView), text: 'Which door should I open with the bronze key?', options: [{ label: 'the north door', pick: () => undefined }, { label: 'the east door', pick: () => undefined }, { label: 'never mind', pick: () => undefined }] };
    const sceneTeams = scene === 'portal' ? portalSceneTeams : scene === 'content' || scene.startsWith('fog-') ? contentSceneTeams : previewTeams;
    // dev: `heroes=1` stands heroes in the content scene's chest, enemy, key and boss rooms, or in the portal rooms (hero vs content overlap)
    const heroes = new URLSearchParams(window.location.search).has('heroes');
    const teams = heroes && scene === 'content'
      ? ['scene-chest-0', 'scene-enemy-6', 'scene-key-2', 'scene-boss'].map((room, i) => ({ ...previewTeams[i % previewTeams.length]!, room }))
      : heroes && scene === 'portal' ? sceneTeams.map((t) => ({ ...t, room: t.room.replace(/-a-5$/, '-portal-1') })) : sceneTeams;
    return (
      <main className="splash">
        <h1>{APP_NAME}</h1>
        <PixiBoard view={scene === 'hotbar' ? hotbarView : view} teams={teams} myTeamId="me" labyrinthsShown={scene === 'portal' ? 3 : scene === 'boss-door' ? 2 : undefined} speech={speech ?? (scene === 'hotbar' && ask ? sample : scene === 'hotbar' ? staleSample : null)} onMove={(to) => ((window as unknown as { __moves: string[] }).__moves ??= []).push(to)} />
        {/* item-modal-01/02: the frame over the dimmed board with every part (`item=<id>` texts) */}
        {scene === 'item-modal' && (
          <div className="modal-backdrop">
            <ModalFrame>
              <ModalPlaque>{itemName(modalItem)}</ModalPlaque>
              <ModalSprite src={modalItem === 'key:bronze' ? '/art/ui/ui_item_key_bronze_01.png' : '/art/ui/ui_item_unknown_01.png'} />
              <ModalPanel>{itemDef(modalItem)?.description}</ModalPanel>
              <ModalDivider />
              <p className="modal-ask">Use this item now?</p>
              {/* dev: `off=1` shows the disabled Use item with its reason, `pressed=1` the pressed face, `hover=1` the hover face */}
              <ModalButton look="use" disabled={modalOff} forcePressed={new URLSearchParams(window.location.search).has('pressed')} forceHover={new URLSearchParams(window.location.search).has('hover')}>Use item</ModalButton>
              {modalOff && <p className="modal-reason">It works on its own while you carry it.</p>}
              <ModalButton look="cancel" forceHover={new URLSearchParams(window.location.search).has('hover')}>Cancel</ModalButton>
            </ModalFrame>
          </div>
        )}
        {scene === 'hotbar' && <Hotbar view={hotbarView} onSpeak={setSpeech} onUseKey={(to) => ((window as unknown as { __keys: string[] }).__keys ??= []).push(to)} onUseItem={(item) => ((window as unknown as { __items: string[] }).__items ??= []).push(item)} />} {/* inventory-hotbar: one key stack, registry items in registry order (sys-02) + empty slots */}
      </main>
    );
  }
  if (import.meta.env.DEV && SPEC_ROUTES.includes(window.location.pathname)) return <SpecPage path={window.location.pathname} />;
  if (window.location.pathname === '/admin') {
    if (auth.kind === 'loading') return <main className="splash">…</main>;
    if (auth.kind !== 'user' || !auth.me.isAdmin) return <main className="splash"><p>Admins only.</p><a className="button" href="/">Back</a></main>;
    return <AdminPage />;
  }

  if (auth.kind !== 'user') {
    return (
      <main className="splash">
        <h1>{APP_NAME}</h1>
        <p>A dungeon-crawl bingo for Old School RuneScape.</p>
        {auth.kind === 'loading' ? (
          <p className="status">...</p>
        ) : (
          <a className="button" href="/api/auth/login">
            Log in
          </a>
        )}
      </main>
    );
  }

  const me = auth.me;
  return (
    <main className="game">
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
            <label className="reveal" title="Admin preview: show every cell (players always see fog)">
              <input type="checkbox" checked={reveal} onChange={(e) => setReveal(e.target.checked)} /> reveal board
            </label>
          )}
          {import.meta.env.DEV && me.isAdmin && (
            <label className="reveal" title="Dev only: walk through any passage, ignoring tasks, locked doors and one-way arrows">
              <input type="checkbox" checked={freeMoveOn} onChange={(e) => setFreeMove(e.target.checked)} /> free move
            </label>
          )}
          {me.isAdmin && <a href="/admin">Dungeon master</a>}
          <form method="post" action="/api/auth/logout">
            <button type="submit" className="link">
              Log out
            </button>
          </form>
        </nav>
      </header>
      {game ? (
        <>
          {game.event && view && <PixiBoard view={view} teams={game.teams ?? []} myTeamId={game.team?.id ?? ''} speech={speech} onMove={onBoardMove} revealAll={!!game.revealAll} labyrinthsShown={import.meta.env.DEV && game.revealAll ? 3 : undefined} />} {/* dev: reveal-all shows every labyrinth's shape (board-layouts-01) */}
          {game.event && view && <Hotbar view={view} onUseKey={onUseKey} onUseItem={onUseItem} onSpeak={setSpeech} />} {/* under the board, never over it (owner) */}
          <TextBoard game={view ? { ...game, view } : game} error={error} onMove={onMove} onUseKey={onUseKey} onOpenChest={onOpenChest} lastLoot={lastLoot} bossPrompt={boss.prompt?.kind} onBossPrompt={boss.reopen} />
          {boss.open && boss.prompt && (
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
      <details className="dink">
        <summary>Dink setup · RSN: {me.rsn ?? 'not set yet — ask the dungeon master'}</summary>
        <p>In RuneLite, open the "Dink for Discord" plugin, set Min Loot Value to 0 and paste this as the Loot webhook URL. Keep it private: it identifies you.</p>
        <code>{me.dinkWebhookUrl}</code>
      </details>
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
  const view = useMemo(() => bossDoorSceneView(open ? 'open' : 'sealed'), [open]);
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
