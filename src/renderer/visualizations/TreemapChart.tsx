import React, { useMemo } from 'react';
import * as d3 from 'd3';

interface FolderNode {
  name: string;
  path: string;
  size: number;
  children?: FolderNode[];
}

interface TreemapChartProps {
  data: FolderNode;
  formatBytes: (bytes: number) => string;
}

const WIDTH = 360;
const HEIGHT = 220;

export function TreemapChart({ data, formatBytes }: TreemapChartProps) {
  const { root, color } = useMemo(() => {
    const hierarchy = d3
      .hierarchy<FolderNode>(data)
      .sum((d) => (d.children && d.children.length > 0 ? 0 : d.size))
      .sort((a, b) => (b.value || 0) - (a.value || 0));

    const treemap = d3.treemap<FolderNode>().size([WIDTH, HEIGHT]).paddingInner(2);

    const rectRoot = treemap(hierarchy as d3.HierarchyRectangularNode<FolderNode>) as d3.HierarchyRectangularNode<FolderNode>;

    const colorScale = d3.scaleOrdinal<string, string>(d3.schemeTableau10);
    return { root: rectRoot, color: colorScale };
  }, [data]);

  const leaves = root.leaves() as d3.HierarchyRectangularNode<FolderNode>[];

  return (
    <div className="chart-container">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="treemap-chart">
        {leaves.map((leaf, index) => {
          const width = leaf.x1 - leaf.x0;
          const height = leaf.y1 - leaf.y0;
          const label = leaf.data.name;
          const value = leaf.value || 0;

          return (
            <g key={`${leaf.data.path}-${index}`} transform={`translate(${leaf.x0},${leaf.y0})`}>
              <rect
                width={width}
                height={height}
                rx={4}
                fill={color(label)}
                opacity={0.9}
              />
              {width > 80 && height > 18 && (
                <text x={6} y={16} className="chart-label">
                  {label}
                </text>
              )}
              <title>{`${leaf.data.path}\n${formatBytes(value)}`}</title>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
