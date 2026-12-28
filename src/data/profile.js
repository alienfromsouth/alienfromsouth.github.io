// EDIT THIS FILE: it holds your name, links and About text. Projects are in projects.js, services in services.js.
export const profile = {
  name: 'ALIENFROMSOUTH',
  brand: 'ALIENFROMSOUTH',
  pitch: 'I design and build websites, online stores and web apps.',      // the plain line on Home
  city: 'Kathmandu',
  timeZone: 'Asia/Kathmandu',           // for the clock on Home
  email: 'saugatrasailee12@gmail.com',
  credit: 'balikali666',
  portrait: '/photo.webp',
  homePhoto: '/me.webp',                // drawn with characters on Home: a cut-out photo without background
  video: '/media/about.mp4',            // plays inside the TV on the About page (put your own file in public/media/)
  videoPoster: '/media/about-poster.jpg',
  menuVideo: '/media/menu.mp4',          // plays behind the side menu at 30% opacity
  // Add or remove links here. `icon` can be: instagram, facebook, youtube, discord, x, github, linkedin, tiktok, twitch, spotify
  socials: [
    { name: 'Instagram', icon: 'instagram', url: 'https://www.instagram.com/saugatrasailee/' },
    { name: 'Facebook', icon: 'facebook', url: 'https://www.facebook.com/saugat.rasailee.2025' },
    { name: 'YouTube', icon: 'youtube', url: 'https://www.youtube.com/@gulashimoto' },
    { name: 'Discord', icon: 'discord', url: 'https://discord.com/users/1208792546579582987' },
  ],
  // Home: "Right now I'm a ..." Each line has its own pixel form. `shape` can be: face, cursor, code, bag, planet. Two words each works best.
  forms: [
    { text: 'human, mostly', shape: 'face' },
    { text: 'web designer', shape: 'cursor' },
    { text: 'web developer', shape: 'code' },
    { text: 'store builder', shape: 'bag' },
    { text: 'motion designer', shape: 'planet' },
  ],
  // The Contact page. `needs` are the choices in the message: "I need ..."
  contact: {
    title: 'Make contact.',
    lead: 'Open to freelance projects and full-time roles. Fill in the blanks and I will get your signal.',
    needs: ['a website', 'an online store', 'a web app', 'some motion', 'something strange'],
  },
  // The About page, top to bottom
  about: {
    title: 'Not from around here.',
    intro: "I'm the human behind ALIENFROMSOUTH. From Kathmandu, I design and build websites, online stores and the motion that makes them feel alive.",
    story: 'My work runs from a tile catalogue with its own admin panel to one-page sites for a dental clinic, a formalwear label and a construction company. I like big type, smooth movement and one odd detail you will remember tomorrow.',
    facts: [
      ['Species', 'Human, mostly'],
      ['Landed in', 'Kathmandu, Nepal'],
      ['Builds', 'Websites, stores, web apps'],
      ['Off duty', 'Taking photos, drawing strange faces'],
    ],
    // tools circling the UFO: inner orbit, outer orbit
    tools: [['React', 'Next.js', 'Node.js'], ['HTML', 'CSS', 'JavaScript', 'GSAP', 'PostgreSQL']],
  },
}