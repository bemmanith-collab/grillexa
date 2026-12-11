import React, { useEffect, useState } from 'react';
import botImg from '../assets/dec-bot.webp';
import shovelImg from '../assets/dec-shovel.webp';
import fistImg from '../assets/dec-fist.webp';

// December's living diorama (1–23 Dec, festive key 'dec'). Styles live in
// festive.css under "December diorama".
//
// A night stage drawn in CSS and SVG — spotlight, snowy ground, pine trees —
// with the 3D mascot in the middle, whose shovel really digs and flings. The festive snow canvas falls over the whole screen.
// The scene opens once per tab with the camera moving in through a glass case.
//
// The story is a React state machine: shovel 4s → tired 1s → eat 2s →
// charged 2s, repeat. React only flips data-phase; CSS animates transforms
// and opacity. The loop pauses while the app is in the background.
const PHASES = [
  ['shovel', 4000],
  ['tired', 1000],
  ['eat', 2000],
  ['charged', 2000],
];

// A puff only answers a tap on bare background, never on something the app uses.
const BUSY = 'button, a, input, select, textarea, label, [role="button"], .card, .modal, .modal-backdrop, .tabbar, .sidebar, .mobile-topbar, .chat-fab, .chat-pop, table, form';

let puffSeq = 0;

// The mascot: your 3D robot, cut out of its studio shot, with the shovel as a
// separate piece that pivots in its fist (.bot-shovel) so it really digs and
// flings. The shovel sits behind the body and the fist is drawn again on top
// of the handle, so the hand wraps it.
export function Robot() {
  return (
    <div className="bot">
      {/* Behind the body: the handle passes behind it, only the fist is in front. */}
      <div className="bot-shovel">
        <img src={shovelImg} alt="" />
        <span className="bot-load" />
      </div>
      <img className="bot-body" src={botImg} alt="" />
      <img className="bot-fist" src={fistImg} alt="" />
    </div>
  );
}

const TREES = [
  { left: '4%', size: 1, depth: 'back' },
  { left: '14%', size: 1.35, depth: 'front' },
  { left: '24%', size: 0.8, depth: 'back' },
  { left: '72%', size: 0.85, depth: 'back' },
  { left: '82%', size: 1.3, depth: 'front' },
  { left: '93%', size: 1, depth: 'back' },
];

function Tree({ left, size, depth }) {
  return (
    <svg className={`dio-tree ${depth}`} style={{ left, '--s': size }} viewBox="0 0 80 120" aria-hidden="true">
      <rect x="35" y="96" width="10" height="20" rx="2" fill="#4a3426" />
      <path d="M40 4 L64 44 L52 44 L72 74 L58 74 L78 102 L2 102 L22 74 L8 74 L28 44 L16 44 Z" fill="#cfe0ea" />
      <path d="M40 4 L64 44 L52 44 L72 74 L58 74 L78 102 L40 102 Z" fill="#a9c3d2" />
      <path d="M16 44 L64 44 M8 74 L72 74 M2 102 L78 102" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

export default function LivingBackground() {
  const [phase, setPhase] = useState('shovel');
  const [round, setRound] = useState(0);
  const [puffs, setPuffs] = useState([]);
  // The camera moves in through the glass case once per tab, not on every
  // page. It holds on the case ('pre') until the page has settled — started
  // during the first load, the move played while the screen was still busy
  // and was never seen — then moves in ('run').
  // The flag is only read here and written once the move starts: React may
  // run this initializer twice, and writing it here skipped the shot.
  const [intro, setIntro] = useState(() => {
    // Login screen only: nobody opening the dashboard to work should wait.
    if (window.location.pathname !== '/login') return '';
    try {
      if (sessionStorage.getItem('dio-intro')) return '';
    } catch {
      // no storage: play it
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? '' : 'pre';
  });
  // The login card arrives as the camera finishes moving in (festive.css).
  useEffect(() => {
    if (intro) document.documentElement.dataset.dioIntro = intro;
    else delete document.documentElement.dataset.dioIntro;
    return () => delete document.documentElement.dataset.dioIntro;
  }, [intro]);
  useEffect(() => {
    if (intro !== 'pre') return undefined;
    const start = setTimeout(() => {
      try {
        sessionStorage.setItem('dio-intro', '1');
      } catch {
        // no storage: it plays again next page, which is harmless
      }
      setIntro('run');
    }, 900);
    return () => clearTimeout(start);
  }, [intro]);
  useEffect(() => {
    if (intro !== 'run') return undefined;
    const done = setTimeout(() => setIntro(''), 2000);
    return () => clearTimeout(done);
  }, [intro]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPhase('charged');
      return undefined;
    }
    let i = 0;
    let timer = 0;
    function run() {
      setPhase(PHASES[i][0]);
      if (i === 0) setRound((r) => r + 1);
      timer = setTimeout(() => {
        i = (i + 1) % PHASES.length;
        run();
      }, PHASES[i][1]);
    }
    function onVisibility() {
      clearTimeout(timer);
      if (!document.hidden) run();
    }
    run();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // The app's full-height wrappers cover the background, so a layer down there
  // never receives a tap; a document listener answers taps on bare space while
  // every background layer stays pointer-events: none.
  useEffect(() => {
    function onDown(e) {
      if (e.target.closest?.(BUSY)) return;
      const id = ++puffSeq;
      setPuffs((list) => [...list.slice(-5), { id, x: e.clientX, y: e.clientY }]);
      setTimeout(() => setPuffs((list) => list.filter((p) => p.id !== id)), 800);
    }
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, []);

  return (
    <>
      <div className={intro ? `dio dio-${intro}` : 'dio'} data-phase={phase} aria-hidden="true">
        <div className="dio-beam" />
        <div className="dio-trees">
          {TREES.map((t) => (
            <Tree key={t.left} {...t} />
          ))}
        </div>
        <div className="dio-ground" />
        <div className="dio-pool" />
        <div className="dio-stage">
          <div className="dio-pile" key={`pile-${round}`} />
          <div className="dio-bot">
            <div className="dio-energy">
              <div className="dio-energy-fill" />
            </div>
            <Robot />
            <span className="dio-throw" />
            <span className="dio-throw" />
            <span className="dio-throw" />
            <span className="dio-sweat">💧</span>
            <span className="dio-spark">✨</span>
            <span className="dio-spark">✨</span>
          </div>
          <span className="dio-banana">🍌</span>
        </div>
        <div className="dio-glass" />
      </div>
      <div className="snow-puffs" aria-hidden="true">
        {puffs.map((p) => (
          <span key={p.id} className="snow-puff" style={{ left: p.x, top: p.y }}>
            {Array.from({ length: 8 }, (_, k) => (
              <i key={k} style={{ '--a': `${k * 45}deg` }} />
            ))}
          </span>
        ))}
      </div>
    </>
  );
}

// The sign-in greeting's circle: the same robot shovelling in a tiny diorama.
export function AnimatedAvatar() {
  return (
    <div className="dec-avatar" data-phase="shovel" aria-hidden="true">
      <div className="dec-avatar-ground" />
      <div className="dec-avatar-bot">
        <Robot />
      </div>
      {Array.from({ length: 10 }, (_, k) => (
        <i key={k} style={{ '--x': `${(k * 37) % 100}%`, '--d': `${(k % 5) * 0.35}s`, '--s': `${1.6 + (k % 3) * 0.5}s` }} />
      ))}
    </div>
  );
}
