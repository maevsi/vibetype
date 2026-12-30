import type { StyleValue } from 'vue'

// Raleway's extrabold glyphs average about this share of the font size
const GLYPH_WIDTH_RATIO = 0.56

// A title is set large while it fits two lines and smaller in up to three
// otherwise, also when its longest word would not fit a large line, so
// compound words don't break mid-word: this counts its lines at a size.
export const getOgImageTitleLineCount = ({
  fontSize = 88,
  text = '',
  width,
}: {
  fontSize?: number
  text?: string
  width: number
}) => {
  const charactersPerLine = Math.floor(width / (fontSize * GLYPH_WIDTH_RATIO))
  let lineCount = 1
  let lineLength = 0

  for (const word of text.split(/\s+/)) {
    if (word.length > charactersPerLine) return Infinity

    if (lineLength && lineLength + 1 + word.length > charactersPerLine) {
      lineCount++
      lineLength = word.length
    } else {
      lineLength += (lineLength ? 1 : 0) + word.length
    }
  }

  return lineCount
}

export const getOgImageLineClamp = (lines: number): StyleValue => ({
  display: 'block',
  lineClamp: lines,
  overflowWrap: 'anywhere',
  textOverflow: 'ellipsis',
})
