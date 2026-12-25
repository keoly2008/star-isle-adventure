// 注册输入和页面事件，在所有游戏组件就绪后启动。

document.addEventListener('pointerdown', unlock, { passive: true });
document.addEventListener('click', (e) => {
  if (e.target.closest('button')) sfx('tap');
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopWalking();
    save();
  }
  setMusic(track);
});
window.addEventListener('pagehide', save);
window.addEventListener('blur', () => {
  stopWalking();
  save();
});
window.addEventListener('resize', resize);
$('modal').addEventListener('click', (e) => {
  if (e.target === $('modal')) closeDialog();
});
const dirKey = {
  ArrowUp: 0,
  ArrowLeft: 1,
  ArrowDown: 2,
  ArrowRight: 3,
  KeyW: 0,
  KeyA: 1,
  KeyS: 2,
  KeyD: 3,
};
function pressDir(i) {
  if (i === undefined) return;
  route = [];
  target = null;
  if (!keys.includes(i)) keys.push(i);
  if (!moving) tick(performance.now());
}
function release(i) {
  keys = keys.filter((n) => n !== i);
}
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  let k = e.code;
  if (!e.repeat) unlock();
  if (!$('modal').hidden) {
    if ($('showHero') && ['ArrowLeft', 'ArrowRight'].includes(k)) {
      e.preventDefault();
      if (!e.repeat) spin(k === 'ArrowRight' ? 1 : -1);
      return;
    }
    if (k === 'Escape') {
      e.preventDefault();
      closeDialog();
    }
    return;
  }
  if (screen === 'start') {
    if (k === 'Enter' && !e.repeat && document.activeElement.tagName !== 'BUTTON') embark();
    if (k === 'Escape' && g) enterWorld();
    return;
  }
  if (k === 'Tab') return;
  if (k === 'Space' || k === 'Enter' || k in dirKey) e.preventDefault();
  if (e.repeat) return;
  if (screen === 'fight') {
    if (b.locked) return;
    if (k === 'Escape') {
      if (b.balls) commands(false);
      else flee();
    } else if (k === 'KeyC' && b.e.wild) commands(!b.balls);
    else if (/Digit[1-4]/.test(k)) all('button', $('inputs'))[+k[5] - 1]?.click();
    return;
  }
  if (k in dirKey) pressDir(dirKey[k]);
  else if (['Space', 'KeyE', 'Enter'].includes(k)) interact();
  else if (k === 'KeyM') atlas();
  else if (k === 'KeyB') book();
  else if (k === 'KeyQ') team();
  else if (k === 'KeyI') bag();
  else if (k === 'Escape') menu();
});
document.addEventListener('keyup', (e) => release(dirKey[e.code]));
all('#walkpad button').forEach((btn) => {
  let d = Number(btn.dataset.dir);
  btn.onpointerdown = (e) => {
    e.preventDefault();
    btn.setPointerCapture(e.pointerId);
    pressDir(d);
  };
  btn.onlostpointercapture = () => release(d);
});
$('fight').onpointermove = (e) =>
  $('fight').style.setProperty('--pan', Math.round((e.clientX / innerWidth - 0.5) * 17) + 'px');
makeSprites();
resize();
let saved;
try {
  let s = JSON.parse(localStorage.getItem(key));
  if (valid(s)) saved = s;
} catch {}
if (saved) restore(saved);
else start();
requestAnimationFrame(loop);
