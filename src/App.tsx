import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Setting from "./pages/Setting";
import { TooltipProvider } from "./components/ui/tooltip";
// Import any other pages you create down the line, for example:
// import Library from "./pages/Library"; 

export default function App() {
  return (
    <main className="dark bg-black h-screen p-0 m-0 flex flex-col text-white">
       <TooltipProvider>
      <BrowserRouter>
        <Routes>
              <Route path="/" element={<Home />} />
          
        
          <Route path="/settings" element={<Setting/>} /> 
   
        </Routes>
      </BrowserRouter>
      </TooltipProvider>
    </main>
  );
}