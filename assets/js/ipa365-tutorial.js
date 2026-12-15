// IPA365 tutorial only. Chapter names, timings and steps live in _pages/ipa365-tutorial.md.
(() => {
  const root = document.getElementById('ipa365-guide');
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const all = selector => Array.from(root.querySelectorAll(selector));
  const video = find('video');
  const figure = find('figure');
  const gif = find('#guide-gif');
  const cover = find('.play-cover');
  const play = find('#guide-play');
  const mute = find('#guide-sound');
  const expand = find('#guide-expand');
  const range = find('input[type="range"]');
  const save = find('#guide-save');
  const captions = find('#guide-captions');
  const videoMode = find('#guide-video');
  const gifMode = find('#guide-loop');
  const tabs = all('[data-id]');
  const panels = all('[data-panel]');
  const base = root.dataset.media;
  const pageTitle = document.title;
  const watchAll = 'ipa365';
  let selected, looping, steps, length;

  function time(value) {
    const seconds = Math.floor(value);
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }

  function refresh() {
    const playing = !video.paused && !video.ended;
    const at = video.currentTime;
    find('#guide-time').textContent = time(video.ended ? Math.round(length) : at);
    range.value = at;
    range.setAttribute('aria-valuetext', time(at));
    cover.hidden = looping || playing || (at > 0.1 && !video.ended);
    play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    find('#guide-icon').setAttribute('d', playing ? 'M5 4h4v16H5zM15 4h4v16h-4z' : 'M5 3l15 9-15 9z');
    let current;
    if (!looping) {
      for (const step of steps) {
        if (Number(step.dataset.time) <= at + 0.04) current = step;
      }
    }
    for (const step of steps) step.setAttribute('aria-current', String(step === current));
  }

  function start() {
    video.play().catch(refresh);
  }

  function togglePlay() {
    if (video.paused) start();
    else video.pause();
  }

  function setFormat(useGif) {
    looping = !!useGif && selected !== watchAll;
    video.hidden = find('.tools').hidden = looping;
    gif.hidden = !looping;
    if (!looping) video.preload = 'metadata';
    videoMode.setAttribute('aria-pressed', String(!looping));
    gifMode.setAttribute('aria-pressed', String(looping));
    if (looping) {
      video.pause();
      gif.alt = find('h2').textContent + ' · Silent demonstration with captions';
      gif.src = base + selected + '.gif';
    } else {
      gif.removeAttribute('src');
    }
    save.href = base + selected + (looping ? '.gif' : '.mp4');
    save.querySelector('span').textContent = looping ? 'Save GIF' : 'Save MP4';
    find('.guide-hint').textContent = looping
      ? 'The GIF loops silently. Choose a step to play it in the narrated video.' : '';
    refresh();
  }

  function selectChapter(id, autoplay = false) {
    const tab = tabs.find(link => link.dataset.id === id) || find('nav [data-id]');
    selected = tab.dataset.id;
    length = Number(tab.dataset.length);
    const combined = selected === watchAll;
    const panel = panels.find(item => item.dataset.panel === selected);
    const title = panel.dataset.title;
    video.pause();
    video.preload = looping && !combined ? 'none' : 'metadata';
    for (const link of tabs) link.setAttribute('aria-current', String(link === tab));
    for (const item of panels) item.hidden = item !== panel;
    steps = Array.from(panel.querySelectorAll('[data-time]'));
    find('h2').textContent = title;
    find('.jump-heading').textContent = combined ? 'Jump to a tutorial' : 'Jump to a step';
    document.title = id && !combined ? title + ' · ' + pageTitle : pageTitle;
    gifMode.hidden = combined;
    video.poster = base + (combined ? 'poster' : selected) + '.png';
    const src = base + selected + '.mp4';
    if (video.getAttribute('src') !== src) video.src = src;
    video.setAttribute('aria-label', title + ' with narration and captions');
    captions.href = base + selected + '.vtt';
    find('#guide-length').textContent = time(Math.round(length));
    range.max = length;
    setFormat(looping);
    if (autoplay && !looping) start();
  }

  function normalClick(event) {
    return !event.button && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
  }

  for (const link of tabs) {
    const duration = link.querySelector('small');
    if (duration) duration.textContent = time(Math.round(Number(link.dataset.length)));
    link.addEventListener('click', event => {
      if (!normalClick(event)) return;
      event.preventDefault();
      const next = link.dataset.id;
      history.replaceState(null, '', '#' + next);
      if (next !== selected) selectChapter(next, next === watchAll || !video.paused);
      else if (next === watchAll) start();
    });
  }
  for (const link of all('[data-time]')) {
    const at = Number(link.dataset.time);
    link.querySelector('.clock').textContent = time(at);
    link.addEventListener('click', event => {
      if (!normalClick(event)) return;
      event.preventDefault();
      if (looping) setFormat(false);
      video.currentTime = at;
      start();
      const box = figure.getBoundingClientRect();
      if (box.top < 60 || box.bottom > innerHeight - 40) figure.scrollIntoView({ block: 'center' });
    });
  }

  window.addEventListener('hashchange', () => selectChapter(location.hash.slice(1)));
  videoMode.addEventListener('click', () => {
    if (looping) {
      setFormat(false);
      start();
    }
  });
  gifMode.addEventListener('click', () => setFormat(true));
  for (const control of [video, cover, play]) control.addEventListener('click', togglePlay);
  range.addEventListener('input', () => { video.currentTime = Number(range.value); });
  mute.addEventListener('click', () => { video.muted = !video.muted; });
  video.addEventListener('volumechange', () => {
    mute.setAttribute('aria-label', video.muted ? 'Unmute' : 'Mute');
    find('#guide-waves').setAttribute('d', video.muted ? 'M16 9l6 6m0-6-6 6' : 'M16 8q4 4 0 8M19 5q7 7 0 14');
  });

  expand.hidden = !figure.requestFullscreen && !video.webkitEnterFullscreen;
  expand.addEventListener('click', async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (figure.requestFullscreen && document.fullscreenEnabled) await figure.requestFullscreen();
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
  });
  document.addEventListener('fullscreenchange', () => {
    expand.setAttribute('aria-label', document.fullscreenElement ? 'Exit full screen' : 'Full screen');
  });
  for (const event of ['play', 'pause', 'timeupdate', 'ended', 'loadedmetadata', 'seeked']) {
    video.addEventListener(event, refresh);
  }
  video.addEventListener('error', () => {
    find('.guide-hint').textContent = 'The video could not load. You can still follow the written steps below.';
  });

  selectChapter(location.hash.slice(1));
  video.controls = false;
  for (const heading of all('.fallback-heading')) heading.hidden = true;
  for (const el of all('h2, .media-top, .jump-heading')) el.hidden = false;
})();
