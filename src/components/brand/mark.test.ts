import { describe, expect, it } from 'vitest'
import { MORSE_ALPHABET } from '../../data/morseAlphabet'
import { SITE } from '../../config/site'
import {
  MARK_HEIGHT,
  MARK_WIDTH,
  WALRUS,
  WORDMARK,
  WORDMARK_TEXT,
  codeUnits,
  horizontalLockup,
  lockupSvg,
  markSvg,
  signalTrace,
  stackedLockup,
  timing,
  walrusMarkup,
} from './mark'
import { WORDMARK_OUTLINE } from './wordmarkOutline'

/** Read a trace path back into on/off runs, in units. */
function decodeTrace(d: string, unit: number, top: number): string {
  const commands = [...d.matchAll(/([MHV])(-?[\d.]+)(?: (-?[\d.]+))?/g)]
  let x = 0
  let y = 0
  let code = ''
  for (const [, command, a, b] of commands) {
    const value = Number(a)
    if (command === 'M') {
      x = value
      y = Number(b)
    } else if (command === 'V') {
      y = value
    } else if (command === 'H') {
      const units = Math.round((value - x) / unit)
      // Only runs along the pulse tops are tone; the rest is baseline.
      if (y === top) code += units === 1 ? '.' : units === 3 ? '-' : '?'
      x = value
    }
  }
  return code
}

describe('timing', () => {
  it('follows ITU proportions: dit 1, dah 3, gap 1', () => {
    expect(timing('.-')).toEqual([
      { on: true, units: 1 },
      { on: false, units: 1 },
      { on: true, units: 3 },
    ])
    expect(codeUnits('--')).toBe(7)
    // F: dit, gap, dit, gap, dah, gap, dit.
    expect(codeUnits('..-.')).toBe(9)
  })

  it('refuses anything that is not a dot or a dash', () => {
    expect(() => timing('.x')).toThrow()
  })
})

describe('signalTrace', () => {
  const box = { from: 0, to: 100, centre: 50, unit: 5, base: 40, top: 10 }

  it.each(['E', 'T', 'A', 'S', 'O', 'F', 'Q'])('%s decodes back to its own code', (letter) => {
    const code = MORSE_ALPHABET[letter]!
    expect(decodeTrace(signalTrace(code, box), box.unit, box.top)).toBe(code)
  })

  it('centres the keyed part', () => {
    // M is 7 units: 17.5 either side of the centre.
    expect(signalTrace('--', box)).toBe('M0 40 H32.5 V10 H47.5 V40 H52.5 V10 H67.5 V40 H100')
  })
})

describe('the walrus', () => {
  it('draws the head, the tusks, the whiskers and both eyes in the given colour', () => {
    const svg = walrusMarkup('#5df28f')
    expect(svg).toContain(WALRUS.head)
    expect(svg).toContain(WALRUS.tusks)
    expect(svg).toContain(WALRUS.whiskers)
    expect(svg).toContain('stroke="#5df28f"')
    expect(svg).toContain(`stroke-width="${WALRUS.stroke.tusks}"`)
    for (const eye of WALRUS.eyes) {
      expect(svg).toContain(`<circle cx="${eye.cx}" cy="${eye.cy}" r="${eye.r}"`)
    }
  })

  it('keeps the tusks inside the mark box', () => {
    expect(WALRUS.stroke.tusks / 2 + 58).toBeLessThanOrEqual(MARK_HEIGHT)
    expect(34 - WALRUS.stroke.tusks / 2).toBeGreaterThanOrEqual(0)
    expect(50 + WALRUS.stroke.tusks / 2).toBeLessThanOrEqual(MARK_WIDTH)
  })
})

describe('the wordmark', () => {
  it('is SITE.name, traced', () => {
    expect(WORDMARK_TEXT).toBe(SITE.name)
    expect(WORDMARK.text).toBe(SITE.name)
    expect(WORDMARK_OUTLINE.text).toBe(SITE.name)
    expect(WORDMARK.d.length).toBeGreaterThan(1000)
  })

  it('has the proportions of the word, not of a placeholder', () => {
    expect(WORDMARK.capHeight).toBe(700)
    expect(WORDMARK.width / WORDMARK.capHeight).toBeGreaterThan(6)
    expect(WORDMARK.width / WORDMARK.capHeight).toBeLessThan(10)
    // The g descends below the baseline.
    expect(WORDMARK.bottom).toBeGreaterThan(WORDMARK.capHeight)
  })
})

describe('lockups', () => {
  it('centres the wordmark on the mark in the horizontal lockup', () => {
    for (const compact of [false, true]) {
      const l = horizontalLockup(40, compact)
      expect(l.word.y + l.word.cap / 2).toBeCloseTo(l.mark.height / 2, 6)
      expect(l.word.x).toBeGreaterThan(l.mark.width)
      expect(l.width).toBeCloseTo(l.word.x + l.word.width, 6)
    }
  })

  it('gives the compact (header) lockup the larger wordmark', () => {
    expect(horizontalLockup(20, true).word.cap).toBeGreaterThan(horizontalLockup(20).word.cap)
  })

  it('centres both parts of the stacked lockup', () => {
    const l = stackedLockup(80)
    expect(l.mark.x + l.mark.width / 2).toBeCloseTo(l.width / 2, 6)
    expect(l.word.x + l.word.width / 2).toBeCloseTo(l.width / 2, 6)
    expect(l.word.y).toBeGreaterThan(l.mark.height)
  })
})

describe('standalone SVG', () => {
  it('draws the favicon as the walrus in the given colour', () => {
    const svg = markSvg({ size: 16, colour: '#123456' })
    expect(svg).toContain(WALRUS.head)
    expect(svg).toContain('stroke="#123456"')
    expect(svg).toContain('stroke-linecap="round"')
    expect(svg).toContain(`<title>${SITE.name}</title>`)
  })

  it('draws a mono lockup entirely in the one ink', () => {
    const svg = lockupSvg({ theme: 'mono', ink: '#000000' })
    expect(svg).toContain('stroke="#000000"')
    expect(svg).toContain('fill="#000000"')
    expect(svg).toContain(WORDMARK.d.slice(0, 40))
  })
})

