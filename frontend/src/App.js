import { useEffect } from "react";
import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import axios from "axios";
import Screensaver from "./Screensaver";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Home = () => {
  const helloWorldApi = async () => {
    try {
      const response = await axios.get(`${API}/`);
      console.log(response.data.message);
    } catch (e) {
      console.error(e, `errored out requesting / api`);
    }
  };

  useEffect(() => {
    helloWorldApi();
  }, []);

  return (
    <div>
      <header className="App-header">
        <a
          className="App-link"
          href="https://emergent.sh"
          target="_blank"
          rel="noopener noreferrer"
        >
          <img src="https://avatars.githubusercontent.com/in/1201222?s=120&u=2686cf91179bbafbc7a71bfbc43004cf9ae1acea&v=4" />
        </a>
        <p className="mt-5">Building something incredible ~!</p>
        
        <div className="mt-8 space-y-4">
          <div>
            <a 
              href="/screensaver" 
              className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded transition-colors"
            >
              🌸 Launch Pollination Screensaver
            </a>
          </div>
          <div>
            <a 
              href="/screensaver.html" 
              target="_blank"
              className="inline-block bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded transition-colors"
            >
              🚀 Open Standalone Screensaver
            </a>
          </div>
        </div>
        
        <div className="mt-6 text-sm text-gray-300">
          <p>Your p5.js pollination game is now available as a screensaver!</p>
          <p>• React version: Integrated into this app</p>
          <p>• Standalone version: Self-contained HTML file</p>
        </div>
      </header>
    </div>
  );
};

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />}>
            <Route index element={<Home />} />
          </Route>
          <Route path="/screensaver" element={<Screensaver />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
