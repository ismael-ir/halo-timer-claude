/* Lógica pura: construye la secuencia de intervalos. */
(function (root) {
  const KINDS = {
    prepare: 'Preparación', work: 'Trabajo', rest: 'Descanso',
    setrest: 'Descanso entre series', cooldown: 'Enfriamiento'
  };

  function build(w, opts) {
    const out = [];
    const push = (kind, secs, extra) => {
      if (secs > 0) out.push(Object.assign({ kind, secs, name: '', desc: '', img: '', cycle: 0, set: 0 }, extra));
    };
    if (w.type === 'custom') {
      w.intervals.forEach(i => push(i.kind, i.secs, { name: i.name, desc: i.desc, img: i.img }));
      return out;
    }
    push('prepare', w.prepare, { cycle: 1, set: 1 });
    for (let s = 1; s <= w.sets; s++) {
      for (let c = 1; c <= w.cycles; c++) {
        const at = { cycle: c, set: s };
        push('work', w.work, Object.assign({ desc: w.workDesc, img: w.workImg }, at));
        const lastCycle = c === w.cycles, lastSet = s === w.sets;
        const skip = lastCycle && w.cycles > 1 && (
          (lastSet && opts.skipLastRest) ||
          (!lastSet && w.setRest > 0 && opts.skipRestBeforeSetRest));
        if (!skip) push('rest', w.rest, Object.assign({ desc: w.restDesc, img: w.restImg }, at));
      }
      if (s < w.sets) push('setrest', w.setRest, { cycle: w.cycles, set: s });
    }
    push('cooldown', w.cooldown, { cycle: w.cycles, set: w.sets });
    return out;
  }

  const total = seq => seq.reduce((a, i) => a + i.secs, 0);
  const api = { KINDS, build, total };
  if (typeof module !== 'undefined') module.exports = api; else root.Core = api;
})(this);
