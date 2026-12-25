import type { ReturnsData } from "./returns";

export function suggestOwner(data: ReturnsData) {
  if (!data.canDelegate || !data.workload) return null;
  const loads = data.workload;
  const agents = data.members.filter(member => member.agent);
  if (!agents.length || agents.some(member => {
    const load = loads[member.userId];
    return !load || !Number.isSafeInteger(load.pending) || !Number.isSafeInteger(load.overdue)
      || load.overdue < 0 || load.pending < load.overdue;
  })) return null;
  const available = agents.filter(member => loads[member.userId]!.overdue === 0);
  const minimum = Math.min(...available.map(member => loads[member.userId]!.pending));
  return available.filter(member => loads[member.userId]!.pending === minimum);
}
