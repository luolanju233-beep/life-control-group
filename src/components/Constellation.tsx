import { useEffect, useRef, useState } from 'react'
import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3-force'
import { experiments } from '../data/experiments'

interface ConstellationProps {
  activeId: string
  entryCounts: Record<string, number>
  onSelect: (id: string) => void
}

interface GraphNode extends SimulationNodeDatum {
  id: string
  color: string
}

type GraphLink = SimulationLinkDatum<GraphNode> & { key: string }

interface PositionedNode {
  id: string
  x: number
  y: number
}

const connections = [
  ['small-no', 'specific-witness'],
  ['small-no', 'future-vote'],
  ['specific-witness', 'seventy-percent'],
  ['seventy-percent', 'future-vote'],
  ['seventy-percent', 'ten-minute-start'],
  ['future-vote', 'ten-minute-start'],
  ['ten-minute-start', 'empty-minutes'],
  ['empty-minutes', 'small-no'],
]

const initialNodes = experiments.map((experiment, index) => ({
  id: experiment.id,
  x: 300 + Math.cos((index / experiments.length) * Math.PI * 2) * 170,
  y: 260 + Math.sin((index / experiments.length) * Math.PI * 2) * 150,
}))

export function Constellation({ activeId, entryCounts, onSelect }: ConstellationProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const scrimRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 600, height: 520 })
  const [nodes, setNodes] = useState<PositionedNode[]>(initialNodes)
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let simulation: Simulation<GraphNode, GraphLink> | undefined

    const runSimulation = (width: number, height: number) => {
      simulation?.stop()
      const graphNodes: GraphNode[] = experiments.map((experiment) => ({
        id: experiment.id,
        color: experiment.color,
      }))
      const graphLinks: GraphLink[] = connections.map(([source, target]) => ({
        source,
        target,
        key: `${source}-${target}`,
      }))

      simulation = forceSimulation(graphNodes)
        .force(
          'link',
          forceLink<GraphNode, GraphLink>(graphLinks)
            .id((node) => node.id)
            .distance(Math.min(width, height) * 0.32)
            .strength(0.55),
        )
        .force('charge', forceManyBody().strength(width < 500 ? -420 : -330))
        .force('center', forceCenter(width / 2, height / 2))
        .force('collide', forceCollide(width < 500 ? 68 : 58).strength(0.9))
        .force('x', forceX(width / 2).strength(0.1))
        .force('y', forceY(height / 2).strength(0.12))
        .alpha(0.85)
        .alphaDecay(0.035)
        .velocityDecay(0.38)
        .on('tick', () => {
          setNodes(
            graphNodes.map((node) => ({
              id: node.id,
              x: Math.max(48, Math.min(width - 84, node.x ?? width / 2)),
              y: Math.max(42, Math.min(height - 46, node.y ?? height / 2)),
            })),
          )
        })
    }

    const observer = new ResizeObserver(([entry]) => {
      const width = Math.max(300, entry.contentRect.width)
      const height = Math.max(330, entry.contentRect.height)
      setSize({ width, height })
      runSimulation(width, height)
    })

    observer.observe(container)
    return () => {
      observer.disconnect()
      simulation?.stop()
    }
  }, [])

  const highlightedId = hoveredId ?? activeId
  const nodeById = new Map(nodes.map((node) => [node.id, node]))

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' || !scrimRef.current || !containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    scrimRef.current.style.opacity = '1'
    scrimRef.current.style.transform = `translate3d(${event.clientX - rect.left - 80}px, ${event.clientY - rect.top - 80}px, 0)`
  }

  return (
    <div
      className="constellation"
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        if (scrimRef.current) scrimRef.current.style.opacity = '0'
      }}
    >
      <svg
        className="constellation-svg"
        viewBox={`0 0 ${size.width} ${size.height}`}
        role="group"
        aria-label="实验星图。选择一个十字节点，可定位对应实验。"
      >
        <g className="constellation-links" aria-hidden="true">
          {connections.map(([sourceId, targetId]) => {
            const source = nodeById.get(sourceId)
            const target = nodeById.get(targetId)
            if (!source || !target) return null
            const isActive = sourceId === highlightedId || targetId === highlightedId
            return (
              <line
                key={`${sourceId}-${targetId}`}
                x1={source.x}
                y1={source.y}
                x2={target.x}
                y2={target.y}
                className={isActive ? 'constellation-link is-active' : 'constellation-link'}
              />
            )
          })}
        </g>
        {experiments.map((experiment) => {
          const node = nodeById.get(experiment.id)
          if (!node) return null
          const isActive = experiment.id === highlightedId
          const count = entryCounts[experiment.id] ?? 0
          return (
            <g
              key={experiment.id}
              className={`constellation-node${isActive ? ' is-active' : ''}`}
              transform={`translate(${node.x}, ${node.y})`}
              role="button"
              tabIndex={0}
              aria-label={`${experiment.title}，${experiment.themeLabel}${count ? `，已有 ${count} 条记录` : ''}`}
              onClick={() => onSelect(experiment.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onSelect(experiment.id)
                }
              }}
              onMouseEnter={() => setHoveredId(experiment.id)}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => setHoveredId(experiment.id)}
              onBlur={() => setHoveredId(null)}
            >
              <circle className="node-ring" r="24" style={{ stroke: experiment.color }} />
              <path className="node-cross" d="M -9 0 H 9 M 0 -9 V 9" style={{ stroke: experiment.color }} />
              {count > 0 && <circle className="node-record-dot" cx="15" cy="-15" r="4" style={{ fill: experiment.color }} />}
              <text className="node-index" x="18" y="-10">{experiment.index}</text>
              <text className="node-label" x="18" y="10">{experiment.title}</text>
            </g>
          )
        })}
      </svg>
      <div className="cursor-scrim" ref={scrimRef} aria-hidden="true" />
      <p className="constellation-hint">移动指针显影 · 选择节点定位实验</p>
    </div>
  )
}
