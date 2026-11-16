import { applyContract, contractById, contractRefusal, liveContractOffer } from '@runecrawl/shared';
import type { ItemHandler } from './types.js';

/**
 * Blood Contract (contract-02, spec §3 row 30, §5 `contract`): the caster picked one of the three tasks of their saved
 * offer and a rival team; that team's dungeon tasks freeze until the contract task is done (contract-03). One contract
 * per team: a bound or finished target is refused and the item kept. The pipeline resolved Shield / Mirror Charm first —
 * `victim` is the target, or the caster after a reflection; a reflected contract on a caster already under one does
 * nothing. Whatever the outcome, the spent coin voids the offer (`liveContractOffer`), so the next coin rolls afresh.
 */
export const bloodContractHandler: ItemHandler = {
  validate({ ctx, target }, { get }) {
    const offer = liveContractOffer(get(ctx.team.id));
    if (!offer) return 'ask for the contract tasks first';
    if (!offer.tasks.includes(target.task!) || !contractById(target.task!)) return 'that task is not one of the three offered';
    return contractRefusal(get(target.team!));
  },
  apply({ ctx, target, hostile, now }, { get, set }) {
    const me = ctx.team.id;
    const caster = get(me);
    if (caster.contractOffer) set(me, { ...caster, contractOffer: null });
    const victim = get(hostile!.victim);
    if (victim.contract || victim.finished) return { outcome: 'no-effect', detail: { task: target.task } }; // only after a reflection: the target was checked in validate
    const task = contractById(target.task!)!;
    // `use.id` is not exposed to handlers: the contract's own id only has to be unique per team and time
    set(hostile!.victim, applyContract(ctx.board, victim, task, `${task.id}:${now.getTime().toString(36)}`, hostile!.beneficiary));
    return { outcome: 'applied', detail: { task: task.id, title: task.title } };
  },
};
