(() => {
  const root = document.querySelector('.watch');
  if (!root) return;
  const video = root.querySelector('video');
  const open = root.querySelector('.watch-open');
  const cover = root.querySelector('.watch-cover');
  const devices = root.querySelector('.watch-dev');
  const choices = [...root.querySelectorAll('.watch-item')];
  let current = root.querySelector('[aria-current=true]');
  let revision = 0;
  const choose = (choice, device) => {
    revision++;
    video.pause();
    current.removeAttribute('aria-current');
    current = choice;
    current.setAttribute('aria-current','true');
    root.dataset.device = device;
    for (const button of devices.children) button.setAttribute('aria-pressed', String(button.value === device));
    for (const link of choices) link.href = link.href.replace(/-iP(hone|ad)-/, '-' + device + '-');
    root.querySelector('.watch-heading').textContent = current.dataset.title;
    root.querySelector('.watch-note').textContent = current.dataset.note;
    open.href = current.href;
    video.setAttribute('aria-label', device + ' · ' + current.querySelector('span').textContent);
    video.poster = current.href.replace(/\.mp4$/, '.jpg');
    video.src = current.href;
    video.controls = false;
    cover.hidden = false;
  };
  devices.hidden = false;
  for (const button of devices.children) button.addEventListener('click', () => {
    if (button.value !== root.dataset.device) choose(current, button.value);
  });
  choices.forEach(link => link.addEventListener('click', event => {
    if (event.altKey || event.ctrlKey || event.shiftKey || event.metaKey || event.button !== 0) return;
    event.preventDefault();
    if (current !== link) choose(link, root.dataset.device);
    if (video.getBoundingClientRect().bottom > window.innerHeight) root.querySelector('.watch-media').scrollIntoView({block:'center'});
  }));
  const reveal = () => { cover.hidden = true; video.controls = true; };
  cover.addEventListener('click', () => {
    const ticket = revision;
    reveal();
    video.focus({preventScroll:true});
    video.play().catch(() => { if (ticket === revision) reveal(); });
  });
  video.addEventListener('play',reveal);
  video.addEventListener('ended',() => {video.controls=false;cover.hidden=false;});
  video.controls=false;
  cover.hidden=false;
})();
