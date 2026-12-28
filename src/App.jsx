import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AbductionProvider } from './context/AbductionContext.jsx'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import Work from './pages/Work.jsx'
import CaseStudy from './pages/CaseStudy.jsx'
import Services from './pages/Services.jsx'
import Shots from './pages/Shots.jsx'
import About from './pages/About.jsx'
import Contact from './pages/Contact.jsx'
import Lost from './pages/Lost.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <AbductionProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/work" element={<Work />} />
            <Route path="/work/:slug" element={<CaseStudy />} />
            <Route path="/services" element={<Services />} />
            <Route path="/shots" element={<Shots />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="*" element={<Lost />} />
          </Route>
        </Routes>
      </AbductionProvider>
    </BrowserRouter>
  )
}
