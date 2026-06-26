import { Routes, Route } from 'react-router-dom';
import ForgeHero from './components/ForgeHero';
import ServicePage from './routes/ServicePage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<ForgeHero />} />
      <Route path="/services/:slug" element={<ServicePage />} />
      <Route path="*" element={<ForgeHero />} />
    </Routes>
  );
}
