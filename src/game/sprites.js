// Pixel art for the game. Each row is the LEFT half including the middle column; the right half is mirrored.
const COLORS = {
  w: '#ffffff', l: '#c3bdf0', v: '#8379cc', d: '#4c418f', k: '#170a2b', r: '#f0344f', O: '#ff8a2b', y: '#ffd84a',
  b: '#36a3f5', B: '#1c62c4', g: '#94e03f', G: '#4c9c20', p: '#ff74b4', P: '#c43d82', c: '#9cf1ff',
}

const BASE = ['dllllllv', '.dvvvvvd']
const ART = {
  ship: ['.......w', '......lw', '......lv', '.....llv', '.....lcc', '.....lcB', '..r..lvB', '..l.llvd', '.ll.lvvd', '.lvllvvd', 'llvvlvvd', 'lvvdvvdd', 'lvd.vdrd', 'rd..drr.'],
  blue: ['.....ccc', '...cc...', '..c.b...', '.c..bbbb', '.c.bbbbb', 'c..bbwww', 'c..bbwkk', 'c..bbwww', 'c..bbbbb', '.c.bbrrr', '.c.BbbbB', ...BASE, '..d.y..y'],
  yellow: ['.....ccc', '...cc...', '..c.y...', '.c...yyy', '.c..yyyy', 'c..yywwy', 'c..yykwy', 'c..yywwy', 'c..yyyyy', '.c.yykkk', '.c.Oyyyy', ...BASE, '..d.r..r'],
  green: ['.....ccc', '...cc...', '..c..g..', '.c..gggg', '.c.ggggg', 'c.ggwwww', 'c.ggwkkk', 'c.ggwkkw', 'c.gggwww', '.c.ggggg', '.c.GgkkG', ...BASE, '..g.g.g.'],
  pink: ['.....ccc', '...cc...', '..c.....', '.c.....p', '.c..pppp', 'c..ppppp', 'c.ppwkpp', 'c.ppwwpp', 'c.pppppp', '.c.ppkkk', '.c.Ppppp', ...BASE, '..d.O..O'],
  boss: ['............cccc', '..........ccwwcc', '.........cccwccc', '........ccccpppp', '........cccpkppp', '......llllllllll', '...lllllvvvvvvvv', '.lllvvvvvvvvvvvv', 'lvyvvvrvvvyvvvrv', '.dddvvvvvvvvvvvv', '....dddddddddddd', '........yyOOyyyy'],
  star: ['....y', '...yy', '...yw', 'yyyww', '.yyww', '..yyw', '..yyy', '.yy..', '.y...'],
  shield: ['..ccc', '.cc..', 'cc...', 'c...w', 'c..ww', 'c...w', 'cc...', '.cc..', '..ccc'],
  heart: ['.rr..', 'rrrr.', 'rwrrr', 'rwrrr', 'rrrrr', '.rrrr', '..rrr', '...rr', '....r'],
}

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }

function sprite(rows, white) {
  const half = rows[0].length, c = canvas(half * 2 - 1, rows.length), x = c.getContext('2d')
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (!COLORS[ch]) return
    x.fillStyle = white ? '#fff' : COLORS[ch]
    x.fillRect(i, j, 1, 1); x.fillRect(half * 2 - 2 - i, j, 1, 1)
  }))
  return c
}

/* a round rock or planet: three tones, lit from the top left */
function ball(r, [light, mid, dark], bands) {
  const c = canvas(r * 2 + 1, r * 2 + 1), x = c.getContext('2d')
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    if (i * i + j * j > r * r + r * 0.6) continue
    const shade = (i + j) / r + (bands ? Math.sin(j * 1.1 + i * 0.15) * 0.45 : Math.sin(i * 2.3) * Math.cos(j * 1.9) * 0.6)
    x.fillStyle = shade < -0.55 ? light : shade < 0.5 ? mid : dark
    x.fillRect(i + r, j + r, 1, 1)
  }
  return c
}

let cache = null
export function sprites() {
  if (cache) return cache
  cache = { hit: {} }
  for (const k in ART) { cache[k] = sprite(ART[k]); cache.hit[k] = sprite(ART[k], true) }
  cache.rock = ball(6, ['#ff9d8a', '#d3495c', '#7c2450'])
  cache.hit.rock = ball(6, ['#fff', '#fff', '#fff'])
  cache.planet = ball(26, ['#e8705f', '#b8405c', '#6d2358'], true)
  cache.moon = ball(10, ['#7aa7f0', '#4a5fc4', '#2f2f80'], true)
  return cache
}
