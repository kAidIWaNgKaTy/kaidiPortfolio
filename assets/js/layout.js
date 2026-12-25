export const FOCUS_LINE = .46;

export function scrollLayout(items, width, viewportHeight, columns, rowCount) {
  const viewport = Math.max(1, viewportHeight);
  const cellWidth = width / columns;
  const gap = Math.max(12, Math.min(32, viewport * .035));
  const groups = Array.from({ length: rowCount }, () => []);
  items.forEach((item, index) => groups[item.row].push(index));
  groups.forEach(group => group.sort((a, b) =>
    (items[a].order ?? items[a].column) - (items[b].order ?? items[b].column) || a - b
  ));

  const anchors = items.map(item => {
    const smallWidth = Math.floor(Math.min(cellWidth * .88, viewport * .52 * item.ratio));
    const largeWidth = Math.floor(Math.max(smallWidth, Math.min(980, width * .86, viewport * .78 * item.ratio)));
    return {
      ...item,
      smallWidth,
      largeWidth,
      smallX: (item.column + .5) * cellWidth,
      largeX: (item.column + .5 + (item.x || 0)) * cellWidth
    };
  });

  // Reserve one virtual slot for an empty inquiry so its row still exists.
  const slots = groups.flatMap((group, row) => group.length
    ? group.map(index => anchors[index])
    : [{ row, ratio: 1, smallWidth: viewport * .25, largeWidth: viewport * .65 }]
  );
  slots.forEach((anchor, index) => {
    if (!index) {
      anchor.centerY = viewport * FOCUS_LINE;
      return;
    }
    const previous = slots[index - 1];
    const halfHeights = Math.max(
      previous.largeWidth / previous.ratio + anchor.smallWidth / anchor.ratio,
      previous.smallWidth / previous.ratio + anchor.largeWidth / anchor.ratio
    ) / 2;
    anchor.centerY = previous.centerY + Math.ceil(halfHeights + gap);
  });
  slots.forEach((anchor, index) => {
    anchor.focusRadius = Math.min(
      viewport * .49,
      index ? anchor.centerY - slots[index - 1].centerY : Infinity,
      index < slots.length - 1 ? slots[index + 1].centerY - anchor.centerY : Infinity
    );
  });

  const height = Math.ceil(slots[slots.length - 1].centerY + viewport * (1 - FOCUS_LINE));
  const starts = groups.map((_, row) => {
    if (!row) return 0;
    const next = slots.find(anchor => anchor.row === row);
    const previous = slots[slots.indexOf(next) - 1];
    return Math.round((
      previous.centerY + previous.smallWidth / previous.ratio / 2
      + next.centerY - next.smallWidth / next.ratio / 2
    ) / 2);
  });
  const rows = starts.map((start, row) => (starts[row + 1] ?? height) - start);
  return { rows, starts, height, anchors };
}

export function scrollPose(anchor, scrollTop, viewportHeight, width, reducedMotion = false) {
  const distance = Math.abs(anchor.centerY - scrollTop - viewportHeight * FOCUS_LINE);
  const progress = reducedMotion ? 0 : Math.max(0, 1 - distance / anchor.focusRadius);
  const prominence = progress * progress * (3 - 2 * progress);
  const coverWidth = Math.round(anchor.smallWidth + (anchor.largeWidth - anchor.smallWidth) * prominence);
  const coverHeight = coverWidth / anchor.ratio;
  const centerX = anchor.smallX + (anchor.largeX - anchor.smallX) * prominence;
  return {
    width: coverWidth,
    height: coverHeight,
    prominence,
    left: Math.round(Math.max(12, Math.min(width - coverWidth - 12, centerX - coverWidth / 2))),
    top: Math.round(anchor.centerY - coverHeight / 2)
  };
}

export function gridPath(width, height, columns, rowStarts) {
  const vertical = [
    .5,
    ...Array.from({ length: columns - 1 }, (_, index) => Math.round(width * (index + 1) / columns) + .5),
    width - .5
  ];
  const horizontal = [...rowStarts.map(y => Math.round(y) + .5), height - .5];
  return [...new Set(vertical)].map(x => `M${x} 0V${height}`).concat(
    [...new Set(horizontal)].map(y => `M0 ${y}H${width}`)
  ).join(' ');
}
