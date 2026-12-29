import { promises as fs } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { compareColors, stringToColor } from '@iconify/utils/lib/colors'
import {
  SVG,
  cleanupSVG,
  parseColors,
  runSVGO,
  deOptimisePaths,
} from '@iconify/tools'

const currentDir = dirname(fileURLToPath(import.meta.url))

// the half-green drawings follow the theme: black lines take the text color, the green half the primary action color and white details the color on it
const drawingColors = [
  ['black', 'currentColor'],
  ['#15852a', 'var(--action-primary)'],
  ['white', 'var(--on-action-primary)'],
] as const

export const iconCollectionOptimization =
  ({ isColored, isDrawing }: { isColored?: boolean; isDrawing?: boolean }) =>
  async (name: string) => {
    const directory = isColored ? 'colored/' : isDrawing ? 'drawing/' : ''
    const filePath = join(
      currentDir,
      `../app/assets/icons/${directory}${name}.svg`,
    )
    const content = await fs.readFile(filePath, 'utf8')
    const svg = new SVG(content)
    const blackColor = stringToColor('black')

    cleanupSVG(svg)
    parseColors(svg, {
      defaultColor: 'currentColor',
      callback: (attr, colorStr, color) => {
        if (!color) return colorStr

        if (isDrawing) {
          if (['none', 'current'].includes(color.type)) return color

          const drawingColor = drawingColors.find(([source]) => {
            const sourceColor = stringToColor(source)

            return sourceColor && compareColors(color, sourceColor)
          })

          if (drawingColor) return drawingColor[1]

          throw new Error(`Unexpected color "${colorStr}" in attribute ${attr}`)
        }

        if (!isColored) {
          if (blackColor && compareColors(color, blackColor))
            return 'currentColor'

          if (['none', 'current'].includes(color.type)) {
            return color
          }

          throw new Error(`Unexpected color "${colorStr}" in attribute ${attr}`)
        }

        return color
      },
    })
    runSVGO(svg)
    deOptimisePaths(svg)

    return svg.toMinifiedString({}) // first parameter must be set to change height to `1em`
  }
