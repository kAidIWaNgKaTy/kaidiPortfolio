// Vimeo URL parsing and the shared ten-second silent cover loop.
export function vimeoEmbed(link, background = false) {
  const source = new URL(link);
  if (!['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'].includes(source.hostname)) {
    throw new Error('Use a Vimeo video link.');
  }
  const parts = source.pathname.split('/').filter(Boolean);
  const index = parts.findIndex(part => /^\d+$/.test(part));
  if (index < 0) throw new Error('Missing Vimeo video ID.');
  const url = new URL(`https://player.vimeo.com/video/${parts[index]}`);
  const hash = source.searchParams.get('h') || parts[index + 1];
  if (hash) url.searchParams.set('h', hash);
  for (const [key, value] of Object.entries({ dnt: '1', title: '0', byline: '0', portrait: '0' })) {
    url.searchParams.set(key, value);
  }
  if (background) {
    for (const [key, value] of Object.entries({
      background: '1', autoplay: '1', muted: '1', loop: '1', keyboard: '0', quality: '720p'
    })) url.searchParams.set(key, value);
  }
  return url.href;
}

export function aspectRatio(value) {
  return /^\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?$/.test(value || '') ? value : '16 / 9';
}

export const COVER_PREVIEW_SECONDS = 10;
export function previewDuration(duration) {
  return duration > 0 ? Math.min(COVER_PREVIEW_SECONDS, duration) : COVER_PREVIEW_SECONDS;
}

const backgrounds = new Set();
function send(frame, method, value) {
  frame.contentWindow?.postMessage(JSON.stringify({
    method,
    ...(value === undefined ? {} : { value })
  }), 'https://player.vimeo.com');
}
function start(frame) {
  for (const event of ['ready', 'ended', 'timeupdate']) send(frame, 'addEventListener', event);
  send(frame, 'getDuration');
  send(frame, 'setLoop', true);
  send(frame, 'setMuted', true);
  send(frame, 'play');
}
export function loopBackground(frame) {
  backgrounds.add(frame);
  frame.addEventListener('load', () => start(frame));
  const timer = setInterval(() => {
    if (!frame.isConnected) {
      clearInterval(timer);
      backgrounds.delete(frame);
      return;
    }
    send(frame, 'getCurrentTime');
  }, 250);
}

addEventListener('message', event => {
  if (event.origin !== 'https://player.vimeo.com') return;
  let data;
  try {
    data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
  } catch {
    return;
  }
  for (const frame of backgrounds) {
    if (!frame.isConnected) {
      backgrounds.delete(frame);
      continue;
    }
    if (event.source !== frame.contentWindow) continue;
    if (data.method === 'getDuration' && data.value > 0) frame.dataset.duration = data.value;
    if (data.event === 'ready') start(frame);
    const seconds = data.method === 'getCurrentTime' ? Number(data.value) : Number(data.data?.seconds);
    if (data.data?.duration > 0) frame.dataset.duration = data.data.duration;
    const limit = previewDuration(Number(frame.dataset.duration));
    if (data.event === 'ended' || (Number.isFinite(seconds) && seconds >= limit - .12)) {
      if (frame.dataset.seeking === 'true') continue;
      frame.dataset.seeking = 'true';
      send(frame, 'setCurrentTime', 0);
      send(frame, 'play');
      setTimeout(() => { frame.dataset.seeking = 'false'; }, 350);
    }
  }
});
