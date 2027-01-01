import {
  Pause,
  Play,
  RotateCcw,
  Zap,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  DiagramBoundary,
  DiagramCallout,
  DiagramEdge,
  DiagramNode,
  DiagramScene,
  PacketColor,
  SemanticTone,
} from '../types/schema';
import { explainComponent, generateCodeExample, geminiChat } from '../lib/gemini';

const TONE_MAP: Record<SemanticTone, TonePalette> = {
  sage: {
    top: '#E3F4E9',
    left: '#D9EFE0',
    right: '#BFE2CA',
    ink: '#1E6B43',
    stroke: '#1F2421',
    boundaryBg: 'rgba(217, 239, 224, 0.24)',
    boundaryStroke: '#1E6B43',
  },
  sky: {
    top: '#E5F0FB',
    left: '#D8E8F8',
    right: '#BDD6F0',
    ink: '#2B5B84',
    stroke: '#1F2421',
    boundaryBg: 'rgba(216, 232, 248, 0.26)',
    boundaryStroke: '#2B5B84',
  },
  amber: {
    top: '#FDF0DA',
    left: '#FBE8C8',
    right: '#F2D29D',
    ink: '#B45309',
    stroke: '#1F2421',
    boundaryBg: 'rgba(251, 232, 200, 0.28)',
    boundaryStroke: '#B45309',
  },
  coral: {
    top: '#FCE3E2',
    left: '#F9D6D5',
    right: '#F0B6B4',
    ink: '#B91C1C',
    stroke: '#8F1D1D',
    boundaryBg: 'rgba(249, 214, 213, 0.28)',
    boundaryStroke: '#B91C1C',
  },
  lavender: {
    top: '#F0EAF9',
    left: '#E9E1F8',
    right: '#D3C5EE',
    ink: '#5B3A9B',
    stroke: '#1F2421',
    boundaryBg: 'rgba(233, 225, 248, 0.28)',
    boundaryStroke: '#5B3A9B',
  },
  neutral: {
    top: '#FFFFFF',
    left: '#F3EFE6',
    right: '#E4DDD0',
    ink: '#1F2421',
    stroke: '#1F2421',
    boundaryBg: 'rgba(243, 239, 230, 0.4)',
    boundaryStroke: '#7A746A',
  },
};

interface TonePalette {
  top: string;
  left: string;
  right: string;
  ink: string;
  stroke: string;
  boundaryBg: string;
  boundaryStroke: string;
}

const PACKET_COLORS: Record<PacketColor, { dot: string; line: string; glow: string }> = {
  green: { dot: '#1E6B43', line: '#2C8C59', glow: 'rgba(30, 107, 67, 0.4)' },
  blue: { dot: '#2B5B84', line: '#3F79AA', glow: 'rgba(43, 91, 132, 0.4)' },
  amber: { dot: '#B45309', line: '#D97706', glow: 'rgba(180, 83, 9, 0.4)' },
  red: { dot: '#B91C1C', line: '#D13B3B', glow: 'rgba(185, 28, 28, 0.4)' },
  purple: { dot: '#5B3A9B', line: '#7452B8', glow: 'rgba(91, 58, 155, 0.4)' },
};

// Inject animation CSS once
const ANIM_CSS = `
@keyframes isoNodeEnter {
  0% { opacity: 0; transform: translateY(20px) scale(0.85); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes isoNodePulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(30, 107, 67, 0.5); }
  50% { box-shadow: 0 0 0 14px rgba(30, 107, 67, 0); }
}
@keyframes isoNodePulseBad {
  0%, 100% { box-shadow: 0 0 0 0 rgba(185, 28, 28, 0.6); }
  50% { box-shadow: 0 0 0 16px rgba(185, 28, 28, 0); }
}
@keyframes isoPacketFlow {
  0% { offset-distance: 0%; }
  100% { offset-distance: 100%; }
}
.animate-packet {
  animation: isoPacketFlow 2s ease-in-out infinite;
}
@keyframes isoEdgeGlow {
  0%, 100% { stroke-opacity: 0.3; filter: blur(0px); }
  50% { stroke-opacity: 0.8; filter: blur(1.5px); }
}
@keyframes isoBadgeBounce {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.15); }
}
.iso-enter {
  animation: isoNodeEnter 0.6s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.iso-pulse-good {
  animation: isoNodePulse 2.5s ease-in-out infinite;
}
.iso-pulse-bad {
  animation: isoNodePulseBad 2s ease-in-out infinite;
}
.iso-edge-flow {
  animation: isoEdgeGlow 2s ease-in-out infinite;
}
.iso-badge-bounce {
  animation: isoBadgeBounce 1.5s ease-in-out infinite;
}
`;

const styleEl = document.createElement('style');
styleEl.id = 'iso-anim-css';
styleEl.textContent = ANIM_CSS;
if (typeof document !== 'undefined' && !document.getElementById('iso-anim-css')) {
  document.head?.appendChild(styleEl);
}

function renderIsoBox(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  d: number,
  pal: TonePalette,
  strokeWidth = 1.5,
  inset = 0
) {
  const top = `${cx},${cy - ry} ${cx + rx},${cy} ${cx},${cy + ry} ${cx - rx},${cy}`;
  const left = `${cx - rx},${cy} ${cx},${cy + ry} ${cx},${cy + ry + d} ${cx - rx},${cy + d}`;
  const right = `${cx},${cy + ry} ${cx + rx},${cy} ${cx + rx},${cy + d} ${cx},${cy + ry + d}`;
  return (
    <g>
      <polygon
        points={`${cx},${cy - ry + d + 5} ${cx + rx + 2},${cy + d + 5} ${cx},${cy + ry + d + 6} ${cx - rx - 2},${cy + d + 5}`}
        fill="rgba(31, 36, 33, 0.08)"
      />
      <polygon points={left} fill={pal.left} stroke={pal.stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      <polygon points={right} fill={pal.right} stroke={pal.stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      <polygon points={top} fill={pal.top} stroke={pal.stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
    </g>
  );
}

function renderNodeGeometry(node: DiagramNode, pal: TonePalette, selected: boolean, flowing: boolean) {
  const rx = node.w ? node.w / 2 : 52;
  const ry = Math.round(rx * 0.48);
  const d = node.h ?? 28;
  const strokeW = selected ? 2.6 : 1.5;
  const flowGlow = flowing ? `filter: url(#flow-glow-${node.id});` : '';

  switch (node.shape) {
    case 'cylinder': {
      const topY = node.y - 6;
      const botY = topY + d + 6;
      const rCy = Math.round(rx * 0.34);
      const bodyPath = `M ${node.x - rx},${topY} L ${node.x - rx},${botY} A ${rx} ${rCy} 0 0 0 ${node.x + rx},${botY} L ${node.x + rx},${topY} Z`;
      return (
        <g style={flowing ? { filter: 'url(#flow-glow)' } : {}}>
          <ellipse cx={node.x} cy={botY + 5} rx={rx * 0.94} ry={rCy * 0.92} fill="rgba(31, 36, 33, 0.09)" />
          <path d={bodyPath} fill={pal.left} stroke={pal.stroke} strokeWidth={strokeW} strokeLinejoin="round" />
          <path
            d={`M ${node.x},${topY + rCy} L ${node.x},${botY + rCy} A ${rx} ${rCy} 0 0 0 ${node.x + rx},${botY} L ${node.x + rx},${topY} A ${rx} ${rCy} 0 0 1 ${node.x},${topY + rCy} Z`}
            fill={pal.right}
            opacity={0.75}
          />
          <path d={bodyPath} fill="none" stroke={pal.stroke} strokeWidth={strokeW} strokeLinejoin="round" />
          <path
            d={`M ${node.x - rx},${topY + Math.round((d + 6) * 0.48)} A ${rx} ${rCy} 0 0 0 ${node.x + rx},${topY + Math.round((d + 6) * 0.48)}`}
            fill="none"
            stroke={pal.stroke}
            strokeWidth={0.9}
            strokeOpacity={0.35}
          />
          <ellipse cx={node.x} cy={topY} rx={rx} ry={rCy} fill={pal.top} stroke={pal.stroke} strokeWidth={strokeW} />
        </g>
      );
    }
    case 'hexagon': {
      const hRx = rx * 0.92;
      const hRy = Math.round(hRx * 0.62);
      const ptsTop = [
        [node.x, node.y - hRy],
        [node.x + hRx * 0.88, node.y - hRy * 0.42],
        [node.x + hRx * 0.88, node.y + hRy * 0.42],
        [node.x, node.y + hRy],
        [node.x - hRx * 0.88, node.y + hRy * 0.42],
        [node.x - hRx * 0.88, node.y - hRy * 0.42],
      ];
      const topStr = ptsTop.map((p) => p.join(',')).join(' ');
      const side1 = `${ptsTop[4].join(',')} ${ptsTop[3].join(',')} ${ptsTop[3][0]},${ptsTop[3][1] + d * 0.72} ${ptsTop[4][0]},${ptsTop[4][1] + d * 0.72}`;
      const side2 = `${ptsTop[3].join(',')} ${ptsTop[2].join(',')} ${ptsTop[2][0]},${ptsTop[2][1] + d * 0.72} ${ptsTop[3][0]},${ptsTop[3][1] + d * 0.72}`;
      return (
        <g style={flowing ? { filter: 'url(#flow-glow)' } : {}}>
          <polygon
            points={ptsTop.map(([px, py]) => `${px},${py + d * 0.72 + 5}`).join(' ')}
            fill="rgba(31, 36, 33, 0.08)"
          />
          <polygon points={side1} fill={pal.left} stroke={pal.stroke} strokeWidth={strokeW} strokeLinejoin="round" />
          <polygon points={side2} fill={pal.right} stroke={pal.stroke} strokeWidth={strokeW} strokeLinejoin="round" />
          <polygon points={topStr} fill={pal.top} stroke={pal.stroke} strokeWidth={strokeW} strokeLinejoin="round" />
        </g>
      );
    }
    case 'stack': {
      const slabD = Math.max(8, Math.round(d / 3));
      return (
        <g>
          {renderIsoBox(node.x, node.y + slabD * 1.4, rx * 0.94, ry * 0.88, slabD, pal, strokeW)}
          {renderIsoBox(node.x, node.y + slabD * 0.2, rx * 0.94, ry * 0.88, slabD, pal, strokeW)}
          {renderIsoBox(node.x, node.y - slabD * 1.0, rx * 0.94, ry * 0.88, slabD, pal, strokeW)}
        </g>
      );
    }
    case 'grid': {
      const gRx = rx;
      const gRy = ry;
      const base = renderIsoBox(node.x, node.y, gRx, gRy, d * 0.65, pal, strokeW);
      const lines = [0.33, 0.66];
      return (
        <g>
          {base}
          {lines.map((t) => {
            const x1 = node.x - gRx + gRx * t;
            const y1 = node.y - gRy * t;
            const x2 = x1 + gRx;
            const y2 = y1 + gRy;
            const x3 = node.x - gRx + gRx * t;
            const y3 = node.y + gRy * t;
            const x4 = x3 + gRx;
            const y4 = y3 - gRy;
            return (
              <g key={t} stroke={pal.ink} strokeWidth={0.9} strokeOpacity={0.45}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} />
                <line x1={x3} y1={y3} x2={x4} y2={y4} />
              </g>
            );
          })}
        </g>
      );
    }
    case 'diamond': {
      return renderIsoBox(node.x, node.y, rx * 0.82, ry * 1.08, d * 0.6, pal, strokeW);
    }
    case 'block':
    default:
      return renderIsoBox(node.x, node.y, rx, ry, d, pal, strokeW);
  }
}

function getEdgePath(from: DiagramNode, to: DiagramNode, curveOffset = 0): string {
  const sx = from.x;
  const sy = from.y + 4;
  const tx = to.x;
  const ty = to.y + 4;
  const mx = (sx + tx) / 2;
  const my = (sy + ty) / 2;
  const dx = tx - sx;
  const dy = ty - sy;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * curveOffset;
  const ny = (dx / len) * curveOffset;

  if (Math.abs(curveOffset) < 1 && Math.abs(dy) < 14) {
    return `M ${sx} ${sy} L ${tx} ${ty}`;
  }
  const cx = mx + nx;
  const cy = my + ny - (Math.abs(curveOffset) < 1 ? 16 : 0);
  return `M ${sx} ${sy} Q ${cx} ${cy} ${tx} ${ty}`;
}

function renderBoundary(b: DiagramBoundary) {
  const pal = TONE_MAP[b.tone ?? 'neutral'];
  return (
    <g key={b.id} className="pointer-events-none">
      <rect
        x={b.x}
        y={b.y}
        width={b.w}
        height={b.h}
        rx={12}
        fill={pal.boundaryBg}
        stroke={pal.boundaryStroke}
        strokeWidth={1.25}
        strokeDasharray="6 5"
        strokeOpacity={0.7}
      />
      <rect
        x={b.x + 12}
        y={b.y - 10}
        width={Math.max(76, b.label.length * 6.9 + 18)}
        height={20}
        rx={4}
        fill="#FAF8F3"
        stroke={pal.boundaryStroke}
        strokeWidth={1}
        strokeOpacity={0.65}
      />
      <text
        x={b.x + 21}
        y={b.y + 4}
        className="font-mono text-[10px] font-semibold tracking-wider uppercase"
        fill={pal.boundaryStroke}
      >
        {b.label}
      </text>
    </g>
  );
}

function renderCallout(c: DiagramCallout) {
  const pal = TONE_MAP[c.tone ?? 'neutral'];
  const maxLen = Math.max(c.title.length, ...c.lines.map((l) => l.length));
  const width = Math.max(118, Math.min(240, maxLen * 6.4 + 22));
  const height = 24 + c.lines.length * 14 + 8;

  return (
    <g key={c.id} className="iso-enter pointer-events-none" style={{ animationDelay: '0.3s' }}>
      {c.anchorTo && (
        <g>
          <line
            x1={c.anchorTo.x}
            y1={c.anchorTo.y}
            x2={c.x + width / 2}
            y2={c.y + height / 2}
            stroke="#525954"
            strokeWidth={1.1}
            strokeDasharray="3 3"
          />
          <circle cx={c.anchorTo.x} cy={c.anchorTo.y} r={3} fill="#FAF8F3" stroke="#1F2421" strokeWidth={1.25} />
        </g>
      )}
      <rect
        x={c.x + 2}
        y={c.y + 2}
        width={width}
        height={height}
        rx={6}
        fill="rgba(31, 36, 33, 0.08)"
      />
      <rect
        x={c.x}
        y={c.y}
        width={width}
        height={height}
        rx={6}
        fill={c.tone && c.tone !== 'neutral' ? pal.top : '#FFFFFF'}
        stroke="#1F2421"
        strokeWidth={1.25}
      />
      <text
        x={c.x + 10}
        y={c.y + 16}
        className="font-mono text-[10px] font-semibold uppercase tracking-wide"
        fill={c.tone && c.tone !== 'neutral' ? pal.ink : '#525954'}
      >
        {c.title}
      </text>
      {c.lines.map((line, i) => (
        <text
          key={i}
          x={c.x + 10}
          y={c.y + 32 + i * 14}
          className="font-mono text-[10.5px]"
          fill="#1F2421"
        >
          {line}
        </text>
      ))}
    </g>
  );
}

interface IsometricCanvasProps {
  scene: DiagramScene;
  selectedNodeId?: string | null;
  interactiveNodes?: boolean;
  interactiveHint?: string;
  onNodeClick?: (node: DiagramNode) => void;
  onEdgeClick?: (edge: DiagramEdge) => void;
  minHeightClass?: string;
  onFlowComplete?: () => void;
}

export function IsometricCanvas({
  scene,
  selectedNodeId,
  interactiveNodes = false,
  interactiveHint,
  onNodeClick,
  onEdgeClick,
  minHeightClass = 'min-h-[380px]',
  onFlowComplete,
}: IsometricCanvasProps) {
  const [paused, setPaused] = useState(false);
  const [playKey, setPlayKey] = useState(0);
  const [flowingNodes, setFlowingNodes] = useState<Set<string>>(new Set());
  const [flowingEdges, setFlowingEdges] = useState<Set<string>>(new Set());
  const [aiExplanation, setAiExplanation] = useState<{ nodeId: string; text: string; loading: boolean } | null>(null);
  const rawId = useId();
  const scopeId = rawId.replace(/:/g, '');
  const svgRef = useRef<SVGSVGElement | null>(null);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    try {
      if (paused) {
        svg.pauseAnimations?.();
      } else {
        svg.unpauseAnimations?.();
      }
    } catch {
      // Ignore browsers without full SMIL animation control
    }
  }, [paused, playKey, scene]);

  // Simulate data flow - randomly activate nodes/edges to show flowing data
  useEffect(() => {
    if (paused || scene.edges.length === 0) return;

    let interval: NodeJS.Timeout;
    let activeEdgeIdx = 0;

    const tick = () => {
      if (paused) return;

      // Pick a random edge to flow
      const edge = scene.edges[activeEdgeIdx % scene.edges.length];
      activeEdgeIdx++;

      setFlowingEdges((prev) => {
        const next = new Set(prev);
        next.add(edge.id);
        setTimeout(() => next.delete(edge.id), 1500);
        return next;
      });

      // Activate connected nodes
      setFlowingNodes((prev) => {
        const next = new Set(prev);
        next.add(edge.from);
        next.add(edge.to);
        setTimeout(() => {
          next.delete(edge.from);
          next.delete(edge.to);
        }, 1500);
        return next;
      });

      frameRef.current = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [paused, scene.edges, scene.nodes.length]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, DiagramNode>();
    scene.nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [scene.nodes]);

  const activeLegend = useMemo(() => {
    if (scene.legend && scene.legend.length > 0) return scene.legend;
    const seen = new Set<PacketColor>();
    scene.edges.forEach((e) => seen.add(e.color));
    return Array.from(seen).map((color) => ({
      color,
      label: PACKET_COLORS[color].dot ? PACKET_COLORS[color as PacketColor].dot : '#1E6B43',
      ...(PACKET_COLORS[color as PacketColor] ?? { dot: '#1E6B43', line: '#2C8C59', defaultLabel: 'Flow' }),
    }));
  }, [scene.edges, scene.legend]);

  const viewBox = scene.viewBox ?? '0 0 920 480';

  const handleAiExplain = async (node: DiagramNode) => {
    setAiExplanation({ nodeId: node.id, text: '', loading: true });
    try {
      const context = `This is part of a data engineering architecture diagram. Node: ${node.label}. Sub: ${node.sublabel ?? ''}. Tone: ${node.tone}.`;
      const text = await explainComponent(node.label, node.definition ?? node.details?.role, context);
      setAiExplanation({ nodeId: node.id, text, loading: false });
    } catch {
      setAiExplanation({ nodeId: node.id, text: 'AI explanation unavailable.', loading: false });
    }
  };

  const handleGenerateCode = async (node: DiagramNode) => {
    setAiExplanation({ nodeId: node.id, text: '', loading: true });
    try {
      const code = await generateCodeExample(node.label, 'python');
      setAiExplanation({ nodeId: node.id, text: `\`\`\`python\n${code}\n\`\`\``, loading: false });
    } catch {
      setAiExplanation({ nodeId: node.id, text: 'Code generation unavailable.', loading: false });
    }
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border-[2px] border-[#1F2421] bg-[#FFFFFF] ${minHeightClass} flex flex-col shadow-[0_8px_24px_rgba(31,36,33,0.12)]`}
    >
      {/* Flow glow filter defs */}
      <defs>
        <filter id="flow-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        {(['green', 'blue', 'amber', 'red', 'purple'] as PacketColor[]).map((c) => (
          <marker
            key={c}
            id={`arrow-${scopeId}-${c}`}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill={PACKET_COLORS[c].line} />
          </marker>
        ))}
        {(['green', 'blue', 'amber', 'red', 'purple'] as PacketColor[]).map((c) => (
          <linearGradient
            key={`grad-${c}`}
            id={`grad-${scopeId}-${c}`}
            x1="0%" y1="0%" x2="100%" y2="0%"
          >
            <stop offset="0%" stopColor={PACKET_COLORS[c].dot} stopOpacity="0.95" />
            <stop offset="50%" stopColor={PACKET_COLORS[c].line} stopOpacity="0.6" />
            <stop offset="100%" stopColor={PACKET_COLORS[c].dot} stopOpacity="0.95" />
          </linearGradient>
        ))}
      </defs>

      {/* Top controls */}
      <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5">
        {interactiveHint && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#FFFFFF]/95 border border-[#1F2421] text-[11px] font-mono font-medium text-[#1F2421] shadow-sm">
            <Zap className="w-3 h-3 text-[#B45309]" />
            {interactiveHint}
          </div>
        )}
      </div>

      <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setPaused(false);
            setPlayKey((k) => k + 1);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#FFFFFF] hover:bg-[#F3EFE6] border-[1.5px] border-[#1F2421] text-[11px] font-mono font-medium text-[#1F2421] transition-colors cursor-pointer shadow-sm whitespace-nowrap shrink-0"
          title="Replay animation"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Replay</span>
        </button>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border-[1.5px] border-[#1F2421] text-[11px] font-mono font-medium transition-colors cursor-pointer shadow-sm whitespace-nowrap shrink-0 ${
            paused
              ? 'bg-[#D9EFE0] text-[#1E6B43]'
              : 'bg-[#FFFFFF] hover:bg-[#F3EFE6] text-[#1F2421]'
          }`}
          title={paused ? 'Resume animation' : 'Pause animation'}
        >
          {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          <span>{paused ? 'Play' : 'Pause'}</span>
        </button>
      </div>

      {/* Main SVG Viewport */}
      <div className="flex-1 flex items-center justify-center p-2 sm:p-3">
        <svg
          ref={svgRef}
          key={playKey}
          viewBox={viewBox}
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full max-h-[600px] select-none"
          role="img"
          aria-label="Interactive animated data engineering architecture diagram"
        >
          {/* 1. Boundaries */}
          {scene.boundaries?.map(renderBoundary)}

          {/* 2. Edges with flowing packets */}
          {scene.edges.map((edge: DiagramEdge) => {
            const fromNode = nodeMap.get(edge.from);
            const toNode = nodeMap.get(edge.to);
            if (!fromNode || !toNode) return null;

            const pathD = getEdgePath(fromNode, toNode, edge.curveOffset ?? 0);
            const col = PACKET_COLORS[edge.color];
            const pathId = `edge-path-${scopeId}-${playKey}-${edge.id}`;
            const packetCount = Math.max(edge.packets ?? 2, 1);
            const isFlowing = flowingEdges.has(edge.id);
            const speedClass =
              edge.speed === 'fast' ? 'edge-flow-fast' : edge.speed === 'slow' ? 'edge-flow-slow' : 'edge-flow';
            const durSec = edge.speed === 'fast' ? 1.2 : edge.speed === 'slow' ? 3.5 : 2.2;

            const midX = (fromNode.x + toNode.x) / 2;
            const midY = (fromNode.y + toNode.y) / 2 - (edge.curveOffset ? edge.curveOffset * 0.45 : 10);
            const clickable = Boolean(edge.definition || edge.volumeNote || onEdgeClick);

            return (
              <g
                key={edge.id}
                className={`edge-group ${clickable ? 'cursor-pointer' : ''} ${isFlowing ? 'iso-edge-flow' : ''}`}
                onClick={clickable && onEdgeClick ? () => onEdgeClick(edge) : undefined}
                role={clickable ? 'button' : undefined}
                tabIndex={clickable ? 0 : undefined}
                onMouseEnter={() => {
                  if (clickable) {
                    const el = document.getElementById(pathId);
                    if (el) el.setAttribute('stroke-width', '3');
                  }
                }}
                onMouseLeave={() => {
                  if (clickable) {
                    const el = document.getElementById(pathId);
                    if (el) el.setAttribute('stroke-width', edge.color === 'red' ? '2.1' : '1.75');
                  }
                }}
              >
                {/* Base path (subtle) */}
                <path
                  id={pathId}
                  d={pathD}
                  fill="none"
                  stroke={col.line}
                  strokeWidth={edge.color === 'red' ? 2.1 : 1.75}
                  strokeOpacity={0.25}
                />
                {/* Animated flow path */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={`url(#grad-${scopeId}-${edge.color})`}
                  strokeWidth={edge.color === 'red' ? 2.1 : 1.75}
                  strokeDasharray={edge.dashed ? '5 6' : '7 9'}
                  markerEnd={`url(#arrow-${scopeId}-${edge.color})`}
                  className={`${speedClass} ${paused ? 'paused' : ''}`}
                />
                {/* Flowing packets along path */}
                {Array.from({ length: packetCount }).map((_, idx) => (
                  <circle
                    key={idx}
                    r={edge.color === 'red' ? 4.5 : 4}
                    fill={col.dot}
                    stroke="#FAF8F3"
                    strokeWidth={1.2}
                    className={`animate-packet ${isFlowing ? 'iso-pulse-good' : ''}`}
                  >
                    <animateMotion
                      dur={`${durSec}s`}
                      repeatCount="indefinite"
                      begin={`${(idx * durSec) / packetCount}s`}
                      rotate="auto"
                    >
                      <mpath href={`#${pathId}`} />
                    </animateMotion>
                  </circle>
                ))}
                {edge.label && (
                  <g className="pointer-events-none iso-enter" style={{ animationDelay: '0.2s' }}>
                    <rect
                      x={midX - Math.max(30, edge.label.length * 3.5 + 8)}
                      y={midY - 9}
                      width={Math.max(60, edge.label.length * 7 + 16)}
                      height={17}
                      rx={4}
                      fill="#FAF8F3"
                      stroke="#E2DBD0"
                      strokeWidth={1}
                    />
                    <text
                      x={midX}
                      y={midY + 3}
                      textAnchor="middle"
                      className="font-mono text-[9.5px] font-medium"
                      fill={col.dot}
                    >
                      {edge.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* 3. Nodes */}
          {scene.nodes.map((node, nIdx) => {
            const pal = TONE_MAP[node.tone];
            const isSelected = selectedNodeId === node.id;
            const clickable = interactiveNodes || Boolean(node.details) || Boolean(onNodeClick);
            const inspectable = clickable || Boolean(node.definition) || Boolean(node.codeExamples);
            const ry = Math.round((node.w ? node.w / 2 : 52) * 0.48);
            const badgePal = TONE_MAP[node.badgeTone ?? node.tone];
            const badgeText = node.badge ?? '';
            const badgeW = Math.max(54, badgeText.length * 6.3 + 14);
            const labelOffsetY = node.shape === 'cylinder' ? -6 : node.shape === 'stack' ? -6 : 0;
            const isFlowing = flowingNodes.has(node.id);
            const animDelay = (nIdx * 0.08).toFixed(2);

            return (
              <g
                key={node.id}
                opacity={node.dimmed ? 0.4 : 1}
                className={`iso-enter ${node.pulse ? 'iso-pulse-bad' : ''} ${isFlowing ? 'iso-pulse-good' : ''} ${
                  paused ? 'paused' : ''
                } ${inspectable ? 'cursor-pointer' : ''}`}
                style={{
                  animationDelay: `${animDelay}s`,
                  animationDuration: '0.7s',
                  animationFillMode: 'both',
                }}
                onClick={
                  inspectable && (onNodeClick || node.details || node.definition || node.codeExamples)
                    ? () => {
                        onNodeClick?.(node);
                        handleAiExplain(node);
                      }
                    : undefined
                }
                onMouseEnter={() => {
                  const el = document.getElementById(`node-geom-${node.id}`);
                  if (el) el.setAttribute('filter', 'url(#flow-glow)');
                }}
                onMouseLeave={() => {
                  const el = document.getElementById(`node-geom-${node.id}`);
                  if (el) el.removeAttribute('filter');
                }}
                role={inspectable ? 'button' : undefined}
                tabIndex={inspectable ? 0 : undefined}
                aria-label={`${node.label}${node.sublabel ? `, ${node.sublabel}` : ''}`}
              >
                {isSelected && (
                  <ellipse
                    cx={node.x}
                    cy={node.y + (node.h ?? 28) * 0.65}
                    rx={(node.w ? node.w / 2 : 52) + 14}
                    ry={ry + 10}
                    fill="none"
                    stroke="#1E6B43"
                    strokeWidth={2.5}
                    strokeDasharray="6 5"
                    className="iso-badge-bounce"
                  />
                )}

                <g id={`node-geom-${node.id}`}>
                  {renderNodeGeometry(node, pal, isSelected, isFlowing)}
                </g>

                <text
                  x={node.x}
                  y={node.y + labelOffsetY + (node.sublabel ? -1 : 3)}
                  textAnchor="middle"
                  className="text-[11px] font-semibold tracking-tight"
                  fill="#1F2421"
                >
                  {node.label}
                </text>
                {node.sublabel && (
                  <text
                    x={node.x}
                    y={node.y + labelOffsetY + 11}
                    textAnchor="middle"
                    className="font-mono text-[9px] font-medium"
                    fill={pal.ink}
                  >
                    {node.sublabel}
                  </text>
                )}

                {node.badge && (
                  <g className="pointer-events-none">
                    <rect
                      x={node.x - badgeW / 2}
                      y={node.y - ry - 26}
                      width={badgeW}
                      height={19}
                      rx={4}
                      fill={badgePal.top}
                      stroke={node.badgeTone === 'coral' ? '#B91C1C' : '#1F2421'}
                      strokeWidth={1.2}
                    />
                    <text
                      x={node.x}
                      y={node.y - ry - 13}
                      textAnchor="middle"
                      className="font-mono text-[9.5px] font-semibold"
                      fill={badgePal.ink}
                    >
                      {node.badge}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* 4. Callouts */}
          {scene.callouts?.map(renderCallout)}
        </svg>
      </div>

      {/* Legend */}
      {activeLegend.length > 0 && (
        <div className="px-4 py-2.5 border-t border-[#E2DBD0] bg-[#FAF8F3]/90 flex flex-wrap items-center gap-x-4 gap-y-1.5 shadow-sm">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#525954]">
            Data Flow
          </span>
          {activeLegend.map((item) => (
            <div key={`${item.color}-${item.label}`} className="inline-flex items-center gap-1.5 text-[11px] text-[#1F2421]">
              <span
                className="inline-block w-3 h-3 rounded-full border border-[#1F2421]/40 shrink-0 shadow-sm"
                style={{ backgroundColor: PACKET_COLORS[item.color].dot, boxShadow: `0 0 8px ${PACKET_COLORS[item.color].dot}` }}
              />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* AI Explanation Toast */}
      {aiExplanation && (
        <div
          className={`absolute bottom-6 left-6 z-50 w-[340px] rounded-xl border-[1.5px] shadow-2xl ${
            aiExplanation.loading ? 'border-[#B45309] bg-[#FBE8C8]/95' : 'border-[#1E6B43] bg-[#D9EFE0]/95'
          }`}
        >
          <div className="p-4 space-y-2">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${aiExplanation.loading ? 'bg-[#B45309] animate-pulse' : 'bg-[#1E6B43]'}`} />
              <span className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${
                aiExplanation.loading ? 'text-[#B45309]' : 'text-[#1E6B43]'
              }`}>
                {aiExplanation.loading ? 'AI Thinking…' : 'AI Explanation'}
              </span>
              <button
                type="button"
                onClick={() => setAiExplanation(null)}
                className="p-1 rounded hover:bg-[#FFFFFF]/40 text-[#525954] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
            {aiExplanation.loading ? (
              <div className="h-4 w-full rounded bg-[#FFFFFF]/60 animate-pulse" />
            ) : (
              <div className="text-[12px] leading-relaxed text-[#1F2421] whitespace-pre-wrap break-words">
                {aiExplanation.text}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
