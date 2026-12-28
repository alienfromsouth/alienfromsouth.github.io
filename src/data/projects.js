// EDIT THIS FILE: your projects. Each one gets a row on /work and its own page at /work/<slug>.
// `shots`: the first picture is the cover, the rest go in the gallery (1440 x 900 works best, put files in public/work/).
// `color` / `ink`: background and text colour of its card on the wheel.
// `live`: address of the finished site, or null to hide the button.
export const projects = [
  {
    slug: 'bathnroom', color: '#07553f', ink: '#fff', title: 'BathNRoom', year: '2026', kind: 'Online catalogue + admin panel', live: 'https://bathnroom.com',
    text: 'A tile and sanitaryware catalogue with a room visualiser and its own admin panel.',
    brief: 'A tile and sanitaryware business in Nepal needed its large range online, in a form customers can search, compare and ask prices for.',
    did: ['Customer site with search, filters and a quotation cart', 'A visualiser that puts real tiles on the walls and floor of a room', 'Admin panel for products, pages, pictures and menus', 'Server setup, launch and updates'],
    result: 'The site is live. The team can change products, text and home page pictures from the admin panel, without touching code.',
    tools: ['Next.js', 'Node.js', 'PostgreSQL'],
    shots: ['/work/bathnroom-1.webp', '/work/bathnroom-2.webp', '/work/bathnroom-3.webp'],
  },
  {
    slug: 'asali-himali', color: '#a9d267', ink: '#17301c', title: 'Asali Himali', year: '2026', kind: 'Landing page', live: null,
    text: 'Himalayan natural products, sold with mountains, soft greens and one very good momo joke.',
    brief: 'A Himalayan natural products brand needed one page that shows the range and explains its refill idea: wash it, use it, bring it back.',
    did: ['Page design in cream, sage and forest green', 'Product cards built around the real packaging', 'Wave edges, curved pictures and smooth scrolling', 'WhatsApp ordering'],
    result: 'One page that goes from mountain to product to order. The shampoo bar gets its own moment: "Cheaper than a plate of momo."',
    tools: ['HTML', 'CSS', 'GSAP', 'Lenis'],
    shots: ['/work/asali-1.webp', '/work/asali-2.webp', '/work/asali-3.webp'],
  },
  {
    slug: 'alite-construction', color: '#f28a1a', ink: '#12171c', title: 'Alite Construction', year: '2026', kind: 'Landing page', live: null,
    text: 'An engineering firm in Kathmandu, from first drawing to finished house on one page.',
    brief: 'A Kathmandu engineering and construction company needed a page that explains its full service and its lightweight concrete technology in plain words.',
    did: ['Page design in orange, ink and cream', 'A section that explains Cellular Lightweight Concrete', 'Project gallery made from their own 3D renders', 'Clear steps from consultation to handover'],
    result: 'Visitors see the houses first, then the technology, then how to ask for a quote.',
    tools: ['HTML', 'CSS', 'GSAP', 'Lenis'],
    shots: ['/work/alite-1.webp', '/work/alite-2.webp', '/work/alite-3.webp'],
  },
  {
    slug: 'ambassador-designs', color: '#e3c886', ink: '#1b1916', title: 'Ambassador Designs', year: '2026', kind: 'Landing page', live: null,
    text: "Women's formalwear with a curved picture strip that speeds up as you scroll.",
    brief: "A women's formalwear label in Kathmandu needed a page that feels like the clothes: made to measure and sure of itself.",
    did: ['Page design in gold, ink and ivory', 'A curved picture strip that reacts to scroll speed', 'Collection cards made from their own photos', 'Fitting requests through WhatsApp'],
    result: 'The clothes lead, and the button to book a fitting is never far away.',
    tools: ['HTML', 'CSS', 'GSAP', 'Lenis'],
    shots: ['/work/ambassador-1.webp', '/work/ambassador-2.webp', '/work/ambassador-3.webp'],
  },
  {
    slug: 'kirtipur-smile', color: '#2f86ee', ink: '#fff', title: 'Kirtipur Smile Dental', year: '2026', kind: 'Landing page', live: null,
    text: 'A dental clinic page with a giant blue tooth and nothing scary about it.',
    brief: 'A dental clinic in Kirtipur needed a friendly page that explains its treatments and makes booking easy.',
    did: ['Page design in bright blue with an orange accent', 'A big tooth as the opening scene', 'A sliding row of treatments', 'Booking through WhatsApp'],
    result: 'Every section leads back to one action: book an appointment.',
    tools: ['HTML', 'CSS', 'GSAP', 'Lenis'],
    shots: ['/work/kirtipur-1.webp', '/work/kirtipur-2.webp', '/work/kirtipur-3.webp'],
  },
]
