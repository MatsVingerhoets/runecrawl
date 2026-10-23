import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { availableMoves, buildTeamView, caById, acceptReward, chooseHallTrial, DEFAULT_RULES, drawPoolOffer, forgeAtAnvil, hallLeft, initialState, lootVaultOn, move, swapAtJoker, teleport, useKey as openDoor, wakeShrine, offerAtAltar, portalTravel, chestLooted, escapeTo, fightMimic, mimicRewardOn, springBait, baitDoneOn, norm, openChestFor, stealFromMimic, type Board, type TeamState } from '@runecrawl/shared';
import { buildPlaceholder } from '../../../server/src/game/boards/placeholder';
import { FoundModal } from './FoundModal';
import { HallLeaveModal } from './HallLeaveModal';
import { TaskPlaque } from './Hud';
import { nextSpeechId, speechStamp, type Speech } from './hotbarUse';
import { altarLine, grantedLine, hallChosenLine, shrineWokenLine } from './rewardText';
import { RewardModal } from './RewardModal';
import { SpecialRoomModal } from './SpecialRoomModal';
import { hallStage, portalTravelAction, specialRoomHere, type RoomActionDef } from './specialRoom';
import { PixiBoard } from './PixiBoard';
import { useCaBonusLine } from './useCaBonusLine';
import { useChestFind } from './useChestFind';
import { BURST_STYLES } from './chestBurst';
import { previewTeams } from './previewFixture';

/**
 * Dev preview `/preview?scene=walk` (uncleared barriers, owner 2026-10-15): the real dev board and the real engine,
 * played in the browser with nothing stored. Click a neighbour to walk there, click your own room to clear it.
 */
export default function ClearWalk() {
  const board = useMemo<Board>(() => {
    const b = buildPlaceholder(DEFAULT_RULES);
    // room-types-16: `&portal=<id>` turns a task-free room into an Ancient Portal (the sewers board has none on the dev seed)
    const p = new URLSearchParams(window.location.search).get('portal'), r = p ? b.rooms[p] : undefined;
    if (r && !r.task && r.kind !== 'boss') b.rooms[p!] = { ...r, kind: 'ancient-portal', name: 'Ancient Portal' };
    return b;
  }, []);
  // `&room=<id>` starts the walk in that room (e.g. a CA bonus room, ca-05)
  const [state, setState] = useState<TeamState>(() => {
    const s = initialState(board), at = new URLSearchParams(window.location.search).get('room');
    // `&items=shield:2,lucky-coin:1` fills the inventory (room-types-08 / 09: try the Smith's Anvil, the Joker's Room)
    const items = Object.fromEntries((new URLSearchParams(window.location.search).get('items') ?? '').split(',').filter(Boolean).map((p) => { const at = p.lastIndexOf(':'); return at > 0 && /^\d+$/.test(p.slice(at + 1)) ? [p.slice(0, at), Number(p.slice(at + 1))] : [p, 1]; }));
    // `&reward=pool` opens a Monster Room reward: its pool drawn 70 % Buff / 30 % Sabotage (owner 2026-10-16), only Take it
    // room-types-06: `&lure=1` arms a Mimic Lure, as if the team had used one (the next normal chest is the team's mimic)
    const lure = new URLSearchParams(window.location.search).get('lure') ? [{ item: 'mimic-lure' as const, since: new Date().toISOString() }] : [];
    const base = { ...s, inventory: { ...s.inventory, ...items }, armed: [...s.armed, ...lure] };
    const entry = { id: 'preview-pool', source: 'monster', stage: 'choose-pool' as const, room: at ?? s.currentRoom, items: [], mode: 'all' as const, modifiers: [], createdAt: new Date().toISOString() };
    const filled = new URLSearchParams(window.location.search).get('reward') === 'pool' ? drawPoolOffer({ ...base, pendingRewards: [entry] }, entry, DEFAULT_RULES, Math.random).state : base;
    if (!at || !board.rooms[at]) return filled;
    // room-types-11: a held rune opens the barriers next to the start room, as if the team had used it (the preview has no hotbar)
    // room-types-16: `&awake=<id>,<id>` wakes those Ancient Portals as if the team had walked in (standing on one wakes it too)
    const awake = (new URLSearchParams(window.location.search).get('awake') ?? '').split(',').filter((id) => board.rooms[id]?.kind === 'ancient-portal');
    // room-types-05: `&detected=<id>,<id>` as if the team had used a Mimic Detector on those chests
    const detected = (new URLSearchParams(window.location.search).get('detected') ?? '').split(',').filter((id) => board.rooms[id]?.chest);
    const intel = Object.fromEntries(detected.map((id) => [id, { kind: true as const, mimic: board.rooms[id]!.chest!.mimic === true, detected: true as const }]));
    let placed: TeamState = { ...filled, currentRoom: at, visited: [at, ...awake], currentRoomDone: !board.rooms[at].task, portals: [...new Set([...(board.rooms[at].kind === 'ancient-portal' ? [at] : []), ...awake])], intel: { ...filled.intel, ...intel } };
    for (const m of availableMoves(board, placed)) {
      const opened = m.door ? openDoor(board, placed, m.to) : null; // before the room is cleared every move reads 'task-incomplete'
      if (opened?.ok) placed = opened.state;
    }
    return placed;
  });
  const view = useMemo(() => buildTeamView(board, state, []), [board, state]);
  const [speech, setSpeech] = useState<Speech | null>(null);
  const [hovered, setHovered] = useState<string | null>(null); // room-types-14: hover a scouted room for its task
  useCaBonusLine(view, setSpeech);
  // room-types-07: `&bait=<id>,<id>` (or `all`) — a rival left a Bait Chest in those rooms; walking in springs it, as on the server
  const baitTraps = useMemo(() => {
    const ids = (new URLSearchParams(window.location.search).get('bait') ?? '').split(',');
    const rooms = ids.includes('*') || ids.includes('all') ? Object.values(board.rooms).filter((r) => r.kind === 'task').map((r) => r.id) : ids.filter((id) => board.rooms[id]); // `all` (or `*`): every Monster Room
    return rooms.map((room) => ({ room, team: 'rival' }));
  }, [board]);
  const onMove = useCallback((to: string) => setState((s) => {
    const r = move(board, s, to);
    if (r.ok) { const next = lootVaultOn(board, s, hallLeft(s, r.state), DEFAULT_RULES, Math.random, { id: `vault-${Date.now()}`, now: new Date() }); return springBait(board, 'me', s, next, baitTraps, DEFAULT_RULES)?.state ?? next; } // ca-07: walking out of the Hall gives a running trial up; room-types-11: a vault pops up its treasure
    if (r.reason === 'use-teleport') { const tp = teleport(board, s); if (tp.ok) return tp.state; }
    return s;
  }), [board, baitTraps]);
  const onHere = useCallback(() => setState((s) => (s.currentRoomDone ? s : { ...s, currentRoomDone: true, completed: [...s.completed, s.currentRoom] })), []);
  // ca-07: the special room modal and the Hall's trial, played locally like the server would (no expiry here)
  const here = specialRoomHere(view);
  const [hidden, setHidden] = useState<string | null>(null);
  // room-types-16: Travel → the hero asks, the awake portals light up, the pick comes back to the modal to confirm
  const [aim, setAim] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const targets = view.state.portalTargets;
  const portalMode = useMemo(() => (aim && targets?.length ? { item: 'ancient-portal', valid: targets } : null), [aim, targets]);
  const cancelAim = useCallback(() => { setAim(false); setPick(null); setSpeech(null); }, []);
  const onAim = useCallback(() => {
    setAim(true);
    setSpeech({ id: nextSpeechId(), stamp: speechStamp(view), text: 'Which portal?', options: [{ label: 'never mind', pick: cancelAim }] });
  }, [view, cancelAim]);
  const onAction = useCallback(async (a: RoomActionDef): Promise<true | { reason: string }> => {
    if (a.id === 'forge') { // room-types-08: the Smith's Anvil, played locally
      const f = forgeAtAnvil(board, state, a.args?.items, DEFAULT_RULES, Math.random, { id: `forge-${Date.now()}`, now: new Date() });
      if (!f.ok) return { reason: f.reason };
      setState(f.state);
      setHidden(f.state.currentRoom); // the forged item pops up as a reward (owner)
      return true;
    }
    if (a.id === 'offer') { // room-types-14: the Blood Altar, played locally
      const o = offerAtAltar(board, state, a.args?.item, DEFAULT_RULES, `altar-${Date.now()}`);
      if (!o.ok) return { reason: o.reason };
      setState(o.state);
      setHidden(o.state.currentRoom);
      setSpeech({ id: nextSpeechId(), stamp: speechStamp(buildTeamView(board, o.state, [])), text: altarLine(o.effect, buildTeamView(board, o.state, []), o.state.currentRoom) });
      return true;
    }
    if (a.id === 'wake') { // room-types-10: the Cursed Shrine, played locally
      const w = wakeShrine(board, state, DEFAULT_RULES, `shrine-${Date.now()}`);
      if (!w.ok) return { reason: w.reason };
      setState(w.state);
      setHidden(w.state.currentRoom);
      setSpeech({ id: nextSpeechId(), stamp: speechStamp(buildTeamView(board, w.state, [])), text: shrineWokenLine(DEFAULT_RULES.shrine.bossDelta) });
      return true;
    }
    if (a.id === 'swap') { // room-types-09: the Joker's Room, played locally
      const f = swapAtJoker(board, state, a.args?.item, DEFAULT_RULES, Math.random, { id: `swap-${Date.now()}`, now: new Date() });
      if (!f.ok) return { reason: f.reason };
      setState(f.state);
      setHidden(f.state.currentRoom); // the new item pops up as a reward (owner)
      return true;
    }
    if (a.id === 'fight') { // room-types-04: the mimic, played locally (a tap on the own room stands in for the drops)
      const f = fightMimic(board, state, DEFAULT_RULES);
      if (!f.ok) return { reason: f.reason };
      setState(f.state);
      setHidden(f.state.currentRoom);
      setSpeech({ id: nextSpeechId(), stamp: speechStamp(buildTeamView(board, f.state, [])), text: 'Have at you, mimic!' });
      return true;
    }
    if (a.id === 'steal') { // room-types-05: the detected mimic robbed, played locally
      const t = stealFromMimic(board, state, DEFAULT_RULES, Math.random, { id: `steal-${Date.now()}`, now: new Date() });
      if (!t.ok) return { reason: t.reason };
      setState(t.state);
      setHidden(t.state.currentRoom);
      return true;
    }
    if (a.id === 'travel') { // room-types-16: the Ancient Portal, played locally
      const t = portalTravel(board, state, String(a.args?.to));
      if (!t.ok) return { reason: t.reason };
      setState(lootVaultOn(board, state, hallLeft(state, t.state), DEFAULT_RULES, Math.random, { id: `vault-${Date.now()}`, now: new Date() }));
      setAim(false);
      setPick(null);
      setHidden(t.state.currentRoom);
      setSpeech({ id: nextSpeechId(), stamp: speechStamp(buildTeamView(board, t.state, [])), text: 'Through the portal!' });
      return true;
    }
    if (a.id !== 'choose') return { reason: 'Not in this preview.' };
    const r = chooseHallTrial(board, state, a.args?.slot, DEFAULT_RULES, new Date(), Math.random);
    if (!r.ok) return { reason: r.reason };
    setState(r.state);
    setHidden(r.state.currentRoom); // ca-07: the modal steps aside so the hero's line is seen
    const run = r.state.ca.halls[r.state.currentRoom]!;
    setSpeech({ id: nextSpeechId(), stamp: speechStamp(buildTeamView(board, r.state, [])), text: hallChosenLine(run.caId, DEFAULT_RULES.ca.hall.timeLimitMinutes) });
    return true;
  }, [board, state]);
  // room-types-08: an open offer (the anvil's forged item) pops up like in the game; taking it is local too
  const offer = state.pendingRewards[0];
  const onAccept = useCallback((id: string, pick?: number) => {
    const r = acceptReward(state, id, pick);
    if (!r.ok) return;
    setState(r.state);
    setSpeech({ id: nextSpeechId(), stamp: speechStamp(buildTeamView(board, r.state, [])), text: grantedLine(r.granted) });
  }, [board, state]);
  const [leave, setLeave] = useState<{ to: string; trial: string } | null>(null);
  const walk = useCallback((to: string) => {
    const r = view.rooms.find((x) => x.id === view.state.currentRoom);
    if (r?.hall?.run && to !== r.id && hallStage(r) === 'running') setLeave({ to, trial: caById(r.hall.run.caId)?.name ?? 'the trial' });
    else onMove(to);
  }, [view, onMove]);
  useEffect(() => { (window as unknown as { __walk: object }).__walk = { move: onMove, go: walk, clear: onHere, open: () => setHidden(null), state, board }; }, [onMove, walk, onHere, state, board]); // headless checks drive the walk
  // room-types-04: a tap on the own room opens its chest (every team its own roll), or wins a running mimic fight (no drops here)
  // anim-01-chest-open: the item rises out of the chest, then the found-item modal; `&burst=rise|pop|beam|flash` picks the style (owner 2026-10-22: options)
  const chestFind = useChestFind(BURST_STYLES.find((v) => v === new URLSearchParams(window.location.search).get('burst')));
  const { found: chestFound } = chestFind;
  const onTapHere = useCallback(() => {
    const fight = state.encounter?.room === state.currentRoom ? state.encounter : null;
    if (fight) {
      const progress = Object.fromEntries(fight.task.options[0]!.map((q) => [norm(q.items[0]!), q.count]));
      setState(baitDoneOn(state, mimicRewardOn(board, state, { ...state, encounter: { ...fight, progress } }, DEFAULT_RULES, Math.random, { id: `mimic-${Date.now()}`, now: new Date() }).state)); // room-types-07: a bait fight ends the same way, paying nothing
      return;
    }
    if (here) { setHidden(null); return; }
    const chest = board.rooms[state.currentRoom]?.chest;
    if (!chest || chestLooted(state, state.currentRoom)) { onHere(); return; }
    const o = openChestFor(board, state, DEFAULT_RULES, Math.random);
    if (!o.ok) return;
    setState(o.state);
    setHidden(null);
    if (o.mimic) setSpeech({ id: nextSpeechId(), stamp: speechStamp(buildTeamView(board, o.state, [])), text: o.state.intel[state.currentRoom]?.lured ? 'The lure worked: a mimic!' : "It's a mimic!" });
    else chestFound(state.currentRoom, o.items);
  }, [board, state, here, onHere, chestFound]);
  useEffect(() => { Object.assign((window as unknown as { __walk: Record<string, unknown> }).__walk, { tap: onTapHere, smoke: () => setState((s) => { const r = escapeTo(board, s); return r.ok ? r.state : s; }) }); }, [onTapHere, board]); // headless checks: a tap on the own room, a Smoke Bomb out
  // anim-03-hero-run: `__walk.rival(room)` puts Team Green in a room (null takes it off), like a live update would — a move
  // to a neighbouring room shows its run
  const [rival, setRival] = useState<string | null>(null);
  useEffect(() => { Object.assign((window as unknown as { __walk: Record<string, unknown> }).__walk, { rival: setRival }); }, [state]); // after the effect above rebuilds __walk on each change
  const teams = useMemo(() => [{ ...previewTeams[0]!, room: state.currentRoom }, ...(rival ? [{ ...previewTeams[1]!, room: rival }] : [])], [state.currentRoom, rival]);
  // anim-01-chest-open (owner 2026-10-22: "a side by side"): `&auto=1` opens the chest, shows the card, closes it and
  // shuts the chest again, over and over (the chest-open comparison frames this page); `&bare=1` is the board alone; `&zoom=2`
  const params = new URLSearchParams(window.location.search);
  const auto = params.get('auto') === '1', bare = params.get('bare') === '1', zoom = Number(params.get('zoom')) || undefined;
  const preOpen = useRef<TeamState | null>(null), waiting = useRef(false);
  const { shown: cardShown, close: closeCard } = chestFind;
  useEffect(() => {
    if (!auto) return;
    if (cardShown) waiting.current = false;
    let t = 0;
    if (cardShown) t = window.setTimeout(closeCard, 2400);
    else if (waiting.current) return; // the board half is still playing
    else if (!chestLooted(state, state.currentRoom)) t = window.setTimeout(() => { preOpen.current = state; waiting.current = true; onTapHere(); }, 1200);
    else if (preOpen.current) { const before = preOpen.current; t = window.setTimeout(() => setState(before), 900); }
    return () => window.clearTimeout(t);
  }, [auto, state, cardShown, closeCard, onTapHere]);
  if (bare) {
    return (
      <main className="walk-bare">
        <PixiBoard view={view} teams={teams} myTeamId="me" speech={speech} onMove={walk} onHere={onTapHere} burst={chestFind.burst} onBurst={chestFind.onBurst} startZoom={zoom} />
        {chestFind.shown && <FoundModal items={chestFind.shown.items} from={chestFind.shown.from} onClose={chestFind.close} />}
      </main>
    );
  }
  return (
    <main className="splash">
      <p className="hint">Click a neighbouring room to walk in · click your own room to clear it · <a href="/preview?scene=walk">start over</a></p>
      <PixiBoard view={view} teams={teams} myTeamId="me" speech={speech} labyrinthsShown={3} onMove={walk} onHere={onTapHere} onHover={setHovered} targetMode={portalMode} onTarget={setPick} clearBarriers burst={chestFind.burst} onBurst={chestFind.onBurst} startZoom={zoom} />
      <div className="play-task"><TaskPlaque view={view} hover={hovered} /></div>
      {here && hidden !== here.id && !leave && !offer && !portalMode && <SpecialRoomModal key={here.id} view={view} room={here} onAction={onAction} onAim={onAim} onClose={() => setHidden(here.id)} />}
      {here && portalMode && pick && <SpecialRoomModal key={`travel-${pick}`} view={view} room={here} confirm={portalTravelAction(view, pick)} onAction={onAction} onBack={() => setPick(null)} onClose={cancelAim} />}
      {offer && <RewardModal pending={offer} onChoose={() => {}} onAccept={onAccept} />}
      {chestFind.shown && <FoundModal items={chestFind.shown.items} from={chestFind.shown.from} onClose={chestFind.close} />}
      {leave && <HallLeaveModal trial={leave.trial} onLeave={() => { onMove(leave.to); setLeave(null); }} onStay={() => setLeave(null)} />}
    </main>
  );
}
