# ALIENFROMSOUTH portfolio (React)

Run it:

    npm install
    npm run dev        # open the address it prints
    npm run build      # creates the dist/ folder to upload

Where to edit:

- `src/data/profile.js`  your name, roles, city, email, about text
- `src/data/projects.js`  your projects (cards on the /work wheel, card colours, and one page each); pictures go in public/work/
- `src/data/services.js`  what you offer and how a project runs
- `src/data/shots.js`    photos and one-word captions on the /shots page; pictures go in public/shots/
- `public/photo.webp`    your portrait (keep the name, or change it in profile.js)
- `src/pages/`           Home, Work, CaseStudy, Services, Shots, About, Contact (one file per page)
- `src/components/`      Menu, Ticker, Logo, UfoOverlay, Saucer (3D UFO)
- `src/context/AbductionContext.jsx`  the UFO abduction timeline (durations in ms at the top)
- `src/game/`            South Invaders, the shooter behind the Play icon on Home
- `src/styles/`          one CSS file per area

Deploy: push to the `main` branch on GitHub. `.github/workflows/deploy.yml` builds the site and puts it on GitHub Pages.
The repository must be called `<username>.github.io` (or use its own domain), because the site expects to live at the top of its address.
In the repository: Settings > Pages > Source must be "GitHub Actions".

Other hosts: put the address in `.env` (`VITE_SITE_URL=https://...`), run the build and upload the dist/ folder.
