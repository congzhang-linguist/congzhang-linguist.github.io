// Chapter timings and English text live in _pages/ipa365-tutorial.md, translations in _data/ipa365_zh.yml.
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
  const chineseCaptions = find('#guide-captions-zh');
  const videoMode = find('#guide-video');
  const gifMode = find('#guide-loop');
  const tabs = all('[data-id]');
  const panels = all('[data-panel]');
  const base = root.dataset.media;
  const pageTitle = document.title;
  const watchAll = 'ipa365';
  const overview = find('[data-panel="ipa365"]');
  const languages = all('.guide-language button');
  const translatedText = all('[data-zh]').map(el => [el, el.textContent]);
  const translatedLabels = all('[data-zh-label]').map(el => [el, el.getAttribute('aria-label')]);
  const text = (en, zh) => root.lang === 'zh-Hans' ? zh : en;
  let selected, looping, steps, length;

  // Update the current view in place so switching language never reloads the media.
  function updateChapterText() {
    const panel = panels.find(item => item.dataset.panel === selected);
    const title = text(panel.dataset.title, panel.dataset.zhTitle);
    const combined = selected === watchAll;
    const baseTitle = text(pageTitle, pageTitle.replace(overview.dataset.title, overview.dataset.zhTitle));
    document.title = location.hash && !combined ? title + ' · ' + baseTitle : baseTitle;
    find('h2').textContent = title;
    find('.jump-heading').textContent = combined
      ? text('Jump to a tutorial', '跳转到章节') : text('Jump to a step', '跳转到步骤');
    video.setAttribute('aria-label', title + text(' with narration and captions', '（含英文旁白和字幕）'));
    gif.alt = title + text(' · Silent demonstration with captions', '（带英文字幕的无声演示）');
    save.querySelector('span').textContent = text('Save ', '保存 ') + (looping ? 'GIF' : 'MP4');
    let hint = '';
    if (looping) {
      hint = text('The GIF loops silently. Choose a step to play it in the narrated video.',
        'GIF 动图会无声循环播放。点选任一步骤，即可切换到带英文旁白的视频并从该处播放。');
    } else if (video.error) {
      hint = text('The video could not load. You can still follow the written steps below.',
        '视频加载失败。你仍可按照下方的文字步骤练习。');
    }
    find('.guide-hint').textContent = hint;
  }

  function updateSoundLabel() {
    mute.setAttribute('aria-label', video.muted ? text('Unmute', '取消静音') : text('Mute', '静音'));
  }

  function updateFullscreenLabel() {
    expand.setAttribute('aria-label', document.fullscreenElement
      ? text('Exit full screen', '退出全屏') : text('Full screen', '全屏'));
  }

  function switchLanguage(lang) {
    root.lang = lang;
    for (const button of languages) button.setAttribute('aria-pressed', String(button.lang === lang));
    for (const [el, en] of translatedText) el.textContent = text(en, el.dataset.zh);
    for (const [el, en] of translatedLabels) el.setAttribute('aria-label', text(en, el.dataset.zhLabel));
    find('.guide-note').hidden = lang !== 'zh-Hans';
    chineseCaptions.hidden = lang !== 'zh-Hans';
    updateChapterText();
    updateSoundLabel();
    updateFullscreenLabel();
    refresh();
  }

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
    play.setAttribute('aria-label', playing ? text('Pause', '暂停') : text('Play', '播放'));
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
      gif.src = base + selected + '.gif';
    } else {
      gif.removeAttribute('src');
    }
    save.href = base + selected + (looping ? '.gif' : '.mp4');
    updateChapterText();
    refresh();
  }

  function selectChapter(id, autoplay = false) {
    const tab = tabs.find(link => link.dataset.id === id) || find('nav [data-id]');
    selected = tab.dataset.id;
    length = Number(tab.dataset.length);
    const combined = selected === watchAll;
    const panel = panels.find(item => item.dataset.panel === selected);
    video.pause();
    video.preload = looping && !combined ? 'none' : 'metadata';
    for (const link of tabs) link.setAttribute('aria-current', String(link === tab));
    for (const item of panels) item.hidden = item !== panel;
    steps = Array.from(panel.querySelectorAll('[data-time]'));
    gifMode.hidden = combined;
    video.poster = base + (combined ? 'poster' : selected) + '.png';
    const src = base + selected + '.mp4';
    if (video.getAttribute('src') !== src) video.src = src;
    captions.href = base + selected + '.vtt';
    chineseCaptions.href = base + selected + '.zh-Hans.vtt';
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
  for (const button of languages) {
    button.addEventListener('click', () => switchLanguage(button.lang));
  }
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
    updateSoundLabel();
    find('#guide-waves').setAttribute('d', video.muted ? 'M16 9l6 6m0-6-6 6' : 'M16 8q4 4 0 8M19 5q7 7 0 14');
  });

  expand.hidden = !figure.requestFullscreen && !video.webkitEnterFullscreen;
  expand.addEventListener('click', async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (figure.requestFullscreen && document.fullscreenEnabled) await figure.requestFullscreen();
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
  });
  document.addEventListener('fullscreenchange', updateFullscreenLabel);
  for (const event of ['play', 'pause', 'timeupdate', 'ended', 'loadedmetadata', 'seeked']) {
    video.addEventListener(event, refresh);
  }
  video.addEventListener('error', updateChapterText);

  selectChapter(location.hash.slice(1));
  video.controls = false;
  for (const heading of all('.fallback-heading')) heading.hidden = true;
  for (const el of all('h2, .media-top, .jump-heading, .guide-language')) el.hidden = false;
})();
