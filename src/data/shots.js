// Photos on the Shots page. Each frame holds two: the first shows at rest, the second dissolves in on hover or tap.
// Pictures are in public/shots/. `focus` is the part to keep when a picture is wider or taller than the frame (0 to 1, left/top to right/bottom).
export const frames = [
  [
    { src: '/shots/beasts.webp', word: 'Rawr', alt: 'Dark figure with curly hair among sketched, snarling beasts on pink', focus: [0.5, 0.75] },
    { src: '/shots/skull.webp', word: 'Deadish', alt: 'White skull inside a ring of glowing letters: Annunaki is dead', focus: [0.5, 0.5] },
  ],
  [
    { src: '/shots/lake.webp', word: 'Mistery', alt: 'Two people standing by a misty lake with hills behind them at dusk', focus: [0.5, 0.5] },
    { src: '/shots/ride.webp', word: 'Vroom', alt: 'Motorbike rider in a helmet, black and white, blurred by speed', focus: [0.85, 0.5] },
  ],
  [
    { src: '/shots/face.webp', word: 'Grrr', alt: 'Drawn face with spiky blue hair, spiral eyes and gritted teeth', focus: [0.5, 0.5] },
    { src: '/shots/desk.webp', word: 'Footnote', alt: 'Desk from above with a laptop, camera, keyboard and two bare feet, torn-paper edges', focus: [0.5, 0.5] },
  ],
  [
    { src: '/shots/class.webp', word: 'Snoozeology', alt: 'Classroom seen from the back row under purple light', focus: [0.5, 0.6] },
    { src: '/shots/night.webp', word: 'Nocturnerd', alt: 'Laptop glowing on a desk in a dark room', focus: [0.3, 0.3] },
  ],
]
