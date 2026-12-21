import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import Home from './pages/Home.jsx'
import Gallery from './pages/Gallery.jsx'
import Species from './pages/Species.jsx'
import SpeciesDetail from './pages/SpeciesDetail.jsx'
import Topics from './pages/Topics.jsx'
import TopicDetail from './pages/TopicDetail.jsx'
import Trees from './pages/Trees.jsx'
import TreeDetail from './pages/TreeDetail.jsx'
import MapPage from './pages/MapPage.jsx'
import About from './pages/About.jsx'
import Team from './pages/Team.jsx'
import Resources from './pages/Resources.jsx'
import Contact from './pages/Contact.jsx'
import NotFound from './pages/NotFound.jsx'
import { MAINTENANCE, IS_PREVIEW, LOCKED, RETURN_DATE } from './maintenance.js'

// Pages where the footer should not appear (full-screen map)
const NO_FOOTER_ROUTES = ['/map']

export default function App() {
  const { pathname } = useLocation()
  const showFooter = !NO_FOOTER_ROUTES.includes(pathname)
  
  // Maintenance mode: the public only gets the home page and a message
  // every other address sends them back to the home page.
  if (LOCKED) {
    return (
      <>
        <Navbar locked />
        <main className="flex-1 flex flex-col">
          <div className="bg-sand-100 border-b border-sand-200 px-6 pt-24 pb-4 text-center">
            <p className="text-forest-800 text-lg font-semibold">This site is under maintenance.</p>
            <p className="text-bark-600">Please check back on {RETURN_DATE}.</p>
          </div>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </>
    )
  }
  
  return (
    <>
      <Navbar />
      <main className="flex-1 flex flex-col">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/trees" element={<Trees />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/species" element={<Species />} />
          <Route path="/species/:slug" element={<SpeciesDetail />} />
          <Route path="/topics" element={<Topics />} />
          <Route path="/topics/:slug" element={<TopicDetail />} />
          <Route path="/tree/:id" element={<TreeDetail />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/about" element={<About />} />
          <Route path="/team" element={<Team />} />
          <Route path="/resources" element={<Resources />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {showFooter && <Footer />}
      {MAINTENANCE && IS_PREVIEW && (
        <div className="fixed bottom-3 left-3 z-[1200] bg-black/70 text-white text-xs px-3 py-1.5 rounded-full">
          Preview mode — the public sees the maintenance page
        </div>
      )}
    </>
  )
}
