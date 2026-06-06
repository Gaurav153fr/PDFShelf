import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Setting from "./pages/Setting";
import { TooltipProvider } from "./components/ui/tooltip";
import Home from "./pages/Home";
import Test from "./pages/Test";

// Import any other pages you create down the line, for example:
// import Library from "./pages/Library"; 

export default function App() {
  return (
    <main className="dark bg-black h-screen p-0 m-0 flex flex-col text-white">
       <TooltipProvider>
      <BrowserRouter>
        <Routes>
              <Route path="/" element={<Home isSplit={false} />} />
          
        
          <Route path="/settings" element={<Setting/>} /> 
     <Route path="/test" element={<Test/>} /> 
   
        </Routes>
      </BrowserRouter>
      </TooltipProvider>
    </main>
  );
}