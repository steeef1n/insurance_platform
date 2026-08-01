import { useEffect, useRef, useState } from 'react';
import Logo from '../components/Logo';

interface Node {
  angle: number;
  bonus: string;
  bonusPos: 'left' | 'right' | 'top';
}

const nodes: Node[] = [
  { angle: -60, bonus: '+15', bonusPos: 'right' },
  { angle: -10, bonus: '+5', bonusPos: 'top' },
  { angle: 40, bonus: '+15', bonusPos: 'right' },
  { angle: 90, bonus: '+30', bonusPos: 'right' },
  { angle: 140, bonus: '+25', bonusPos: 'right' },
  { angle: 190, bonus: '', bonusPos: 'left' },
  { angle: 240, bonus: '+10', bonusPos: 'left' },
];

function PersonIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 44 44" fill="none" className="drop-shadow-md">
      <defs>
        <linearGradient id="personGrad" x1="0" y1="0" x2="44" y2="44">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
      </defs>
      <circle cx="22" cy="22" r="20" fill="#DBEAFE" stroke="url(#personGrad)" strokeWidth="2" />
      <circle cx="22" cy="16" r="7" fill="url(#personGrad)" />
      <path d="M12 36c0-5.523 4.477-10 10-10s10 4.477 10 10" fill="url(#personGrad)" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg width="90" height="110" viewBox="0 0 80 96" fill="none" className="drop-shadow-xl">
      <defs>
        <linearGradient id="shieldGrad3D" x1="40" y1="4" x2="40" y2="83.2" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="50%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <filter id="shieldGlow">
          <feDropShadow dx="0" dy="4" stdDeviation="8" floodColor="#3B82F6" floodOpacity="0.3" />
        </filter>
      </defs>
      <path
        d="M40 4L8 20v24c0 18.2 13.7 35.2 32 39.2 18.3-4 32-21 32-39.2V20L40 4z"
        fill="url(#shieldGrad3D)"
        stroke="#1E40AF"
        strokeWidth="1.5"
        filter="url(#shieldGlow)"
      />
      {/* 3D highlight */}
      <path
        d="M40 8L14 22v20c0 14 10 27 26 31 16-4 26-17 26-31V22L40 8z"
        fill="white"
        opacity="0.12"
      />
      <path
        d="M30 48l8 8 14-14"
        stroke="white"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

// Random particle configs computed once at module load so render stays pure
const particles = [...Array(12)].map(() => ({
  width: 8 + Math.random() * 20,
  height: 8 + Math.random() * 20,
  left: Math.random() * 100,
  top: Math.random() * 100,
  animationDelay: Math.random() * 5,
  animationDuration: 3 + Math.random() * 4,
}));

export default function HeroSection() {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    setTimeout(() => setVisible(true), 100);
  }, []);

  const cx = 50;
  const cy = 48;
  const radius = 35;

  // Sequential reveal in random order: a random first node pops in, then
  // a dashed line draws itself to the next random node, that node pops in,
  // and so on. After the chain completes, the remaining mesh lines fade in.
  const FIRST_NODE_AT = 600;
  const STEP_MS = 700;
  const LINE_DRAW_MS = 500;
  const [nodesShown, setNodesShown] = useState(0);
  const [chainLinesShown, setChainLinesShown] = useState(0);
  const [meshShown, setMeshShown] = useState(false);

  // Random reveal order, shuffled once per page load (Fisher–Yates)
  const [revealOrder] = useState(() => {
    const order = nodes.map((_, index) => index);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  });

  useEffect(() => {
    const timers: number[] = [];
    timers.push(window.setTimeout(() => setNodesShown(1), FIRST_NODE_AT));
    for (let k = 1; k < nodes.length; k++) {
      const lineAt = FIRST_NODE_AT + (k - 1) * STEP_MS;
      timers.push(window.setTimeout(() => setChainLinesShown(k), lineAt));
      timers.push(window.setTimeout(() => setNodesShown(k + 1), lineAt + LINE_DRAW_MS));
    }
    const meshAt = FIRST_NODE_AT + (nodes.length - 2) * STEP_MS + LINE_DRAW_MS + 500;
    timers.push(window.setTimeout(() => setMeshShown(true), meshAt));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  // Precompute node positions on the circle
  const nodePos = nodes.map((node) => {
    const rad = (node.angle * Math.PI) / 180;
    return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
  });

  // Position of each node in the reveal sequence
  const revealPos = nodes.map((_, index) => revealOrder.indexOf(index));

  // Chain pairs = nodes consecutive in the random reveal order
  const chainPairs = new Set(
    revealOrder.slice(1).map((nodeIndex, k) => {
      const a = Math.min(revealOrder[k], nodeIndex);
      const b = Math.max(revealOrder[k], nodeIndex);
      return `${a}-${b}`;
    }),
  );

  // Mesh lines = all node pairs except the chain pairs
  const meshLines: { i: number; j: number }[] = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (!chainPairs.has(`${i}-${j}`)) meshLines.push({ i, j });
    }
  }

  return (
    <section ref={ref} className="relative bg-mobile-gradient overflow-hidden px-5 pt-6 pb-8">
      {/* Floating particles background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {particles.map((p, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-blue-400/10 animate-float"
            style={{
              width: `${p.width}px`,
              height: `${p.height}px`,
              left: `${p.left}%`,
              top: `${p.top}%`,
              animationDelay: `${p.animationDelay}s`,
              animationDuration: `${p.animationDuration}s`,
            }}
          />
        ))}
      </div>

      <div className={`flex items-center justify-center mb-4 transition-all duration-500 ${visible ? 'opacity-100' : 'opacity-0'}`}>
        <Logo height={80} />
      </div>

      {/* Network diagram container */}
      <div className={`relative w-full max-w-[380px] mx-auto aspect-square transition-all duration-700 ${visible ? 'opacity-100 scale-100' : 'opacity-0 scale-90'}`}>
        {/* SVG background with animated dashed lines */}
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
          <defs>
            <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#BFDBFE" stopOpacity="0.3" />
            </linearGradient>
            {/* Masks that progressively reveal each chain line */}
            {revealOrder.slice(1).map((nodeIndex, k) => (
              k < chainLinesShown ? (
                <mask
                  id={`chain-mask-${k}`}
                  key={`mask-${k}`}
                  maskUnits="userSpaceOnUse"
                  x="0"
                  y="0"
                  width="100"
                  height="100"
                >
                  <path
                    d={`M ${nodePos[revealOrder[k]].x} ${nodePos[revealOrder[k]].y} L ${nodePos[nodeIndex].x} ${nodePos[nodeIndex].y}`}
                    stroke="white"
                    strokeWidth="3"
                    fill="none"
                    pathLength={1}
                    strokeDasharray="1"
                    strokeDashoffset="1"
                    className="chain-line-draw"
                  />
                </mask>
              ) : null
            ))}
          </defs>
          {/* Chain lines: drawn one after another between consecutive revealed nodes */}
          {revealOrder.slice(1).map((nodeIndex, k) => (
            k < chainLinesShown ? (
              <line
                key={`chain-${k}`}
                x1={nodePos[revealOrder[k]].x}
                y1={nodePos[revealOrder[k]].y}
                x2={nodePos[nodeIndex].x}
                y2={nodePos[nodeIndex].y}
                stroke="url(#lineGrad)"
                strokeWidth="0.7"
                strokeDasharray="3 3"
                opacity="0.6"
                className="animate-dash-flow"
                mask={`url(#chain-mask-${k})`}
              />
            ) : null
          ))}
          {/* Remaining mesh lines fade in once the chain is complete */}
          <g style={{ opacity: meshShown ? 1 : 0, transition: 'opacity 0.8s ease' }}>
            {meshLines.map(({ i, j }, index) => (
              <line
                key={`mesh-${index}`}
                x1={nodePos[i].x}
                y1={nodePos[i].y}
                x2={nodePos[j].x}
                y2={nodePos[j].y}
                stroke="url(#lineGrad)"
                strokeWidth="0.7"
                strokeDasharray="3 3"
                opacity="0.6"
                className="animate-dash-flow"
                style={{ animationDelay: `${index * 0.3}s` }}
              />
            ))}
          </g>
          {/* Animated outer circle */}
          <circle
            cx={cx}
            cy={cy}
            r={radius + 3}
            fill="none"
            stroke="#BFDBFE"
            strokeWidth="0.6"
            strokeDasharray="4 4"
            opacity="0.4"
            className="animate-spin-slow"
          />
          {/* Inner glow circle */}
          <circle
            cx={cx}
            cy={cy}
            r={radius - 8}
            fill="none"
            stroke="#DBEAFE"
            strokeWidth="0.4"
            strokeDasharray="2 6"
            opacity="0.5"
            className="animate-spin-reverse"
          />
        </svg>

        {/* Center shield with 3D hover */}
        <div
          className="absolute z-10 shield-3d"
          style={{
            left: `${cx}%`,
            top: `${cy}%`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div className="animate-pulse-glow">
            <ShieldIcon />
          </div>
        </div>

        {/* Person nodes revealed one by one as the chain line reaches them */}
        {nodes.map((node, i) => {
          const { x, y } = nodePos[i];

          return (
            <div
              key={i}
              className={`absolute z-20 transition-all duration-500 ${revealPos[i] < nodesShown ? 'opacity-100 scale-100' : 'opacity-0 scale-0'}`}
              style={{
                left: `${x}%`,
                top: `${y}%`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              <div className="node-float">
                <PersonIcon />

                {/* Bonus badge */}
                {node.bonus && (
                  <div
                    className={`absolute bg-gradient-to-r from-blue-500 to-blue-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md shadow-lg whitespace-nowrap ${
                      node.bonusPos === 'left' ? 'right-full mr-1 top-0' :
                      node.bonusPos === 'top' ? 'left-1/2 -translate-x-1/2 bottom-full mb-1' :
                      'left-full ml-1 top-0'
                    }`}
                  >
                    {node.bonus}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Floating big bonus labels appear after the chain completes */}
        <div
          className={`absolute z-30 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-sm font-bold px-4 py-2 rounded-xl shadow-lg transition-all duration-700 ${meshShown ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'}`}
          style={{ left: '-5%', top: '15%', transitionDelay: '200ms', animation: 'float 4s ease-in-out infinite' }}
        >
          +1,000 бонусов
        </div>

        <div
          className={`absolute z-30 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-sm font-bold px-4 py-2 rounded-xl shadow-lg transition-all duration-700 ${meshShown ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'}`}
          style={{ right: '-5%', bottom: '20%', transitionDelay: '350ms', animation: 'float 3.5s ease-in-out infinite 1s' }}
        >
          +3,000 бонусов
        </div>
      </div>

    </section>
  );
}
