import { useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <div className = "flex justify-center items-center h-screen">
        <h1 className = "text-xl bg-green-300 text-white px-6 py-3 justify-center"></h1>
      </div>
    </>
  )
}

export default App
