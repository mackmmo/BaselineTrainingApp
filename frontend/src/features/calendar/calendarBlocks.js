export const blockColor = (block) => block.color || '#687d52';
export function blocksOnDate(blocks, date) {
  return blocks.filter((b) => b.start <= date && b.end >= date);
}
