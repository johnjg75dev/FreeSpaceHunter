import React, { useMemo } from 'react';
import * as d3 from 'd3';

interface FolderNode {
  name: string;
  path: string;
  size: number;
  children?: FolderNode[];
}

interface SunburstChartProps {
  data: FolderNode;
  formatBytes: (bytes: number) => string;
}

const SIZE = 320;
const RADIUS = SIZE / 2;

export function SunburstChart({ data, formatBytes }: SunburstChartProps) {
  const { nodes, color } = useMemo(() => {
    const root = d3
      .hierarchy<FolderNode>(data)
      .sum((d) => (d.children && d.children.length > 0 ? 0 : d.size))
      .sort((a, b) => (b.value || 0) - (a.value || 0));

    const partitioned = d3
      .partition<FolderNode>()
      .size([2 * Math.PI, RADIUS])(root as unknown as d3.HierarchyRectangularNode<FolderNode>) as d3.HierarchyRectangularNode<FolderNode>;

    const colorScale = d3.scaleOrdinal<string, string>(d3.schemeTableau10);
    return {
      nodes: partitioned.descendants().filter((node) => node.depth > 0) as d3.HierarchyRectangularNode<FolderNode>[],
      color: colorScale,
    };
  }, [data]);

  const arc = d3
    .arc<d3.HierarchyRectangularNode<FolderNode>>()
    .startAngle((d) => d.x0)
    .endAngle((d) => d.x1)
    .innerRadius((d) => d.y0)
    .outerRadius((d) => d.y1);

  const getColorKey = (node: d3.HierarchyRectangularNode<FolderNode>) => {
    if (!node.parent) return node.data.name;
    return node.ancestors()[node.depth - 1]?.data.name || node.data.name;
  };

  return (
    <div className="chart-container">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="sunburst-chart">
        <g transform={`translate(${RADIUS},${RADIUS})`}>
          {nodes.map((node, index) => {
            const path = arc(node);
            if (!path) return null;
            const value = node.value || 0;
            return (
              <path
                key={`${node.data.path}-${index}`}
                d={path}
                fill={color(getColorKey(node))}
                opacity={0.9}
              >
                <title>{`${node.data.path}\n${formatBytes(value)}`}</title>
              </path>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
