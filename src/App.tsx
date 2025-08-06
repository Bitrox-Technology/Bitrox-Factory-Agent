import React from 'react';
import Navbar from './components/Navbar';
import CallInterface from './components/CallInterface';
import Footer from './components/Footer';

function App() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <main className="flex-1 py-12">
        <CallInterface />
      </main>
      <Footer />
    </div>
  );
}

export default App;